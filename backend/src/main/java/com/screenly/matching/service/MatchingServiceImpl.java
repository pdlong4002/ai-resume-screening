package com.screenly.matching.service;

import com.screenly.jd.service.JdLookupService;
import com.screenly.audit.service.AuditLogService;
import com.screenly.audit.enums.AuditAction;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.common.utils.JsonColumns;
import com.screenly.jd.entity.JobDescription;
import com.screenly.matching.dto.response.SemanticSimilarityResponse;
import com.screenly.matching.config.MatchingProperties;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.matching.dto.ExplanationContext;
import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.service.ResumeLookupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.screenly.common.dto.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;

@Slf4j
@Service
@RequiredArgsConstructor
public class MatchingServiceImpl implements MatchingService {

    /** Giới hạn kích thước trang (P4b). */
    static final int MAX_PAGE_SIZE = 100;

    private final MatchResultRepository matchResultRepository;
    private final ResumeLookupService resumeLookupService;
    private final JdLookupService jdLookupService;
    private final VectorStoreService vectorStoreService;
    private final ScoringEngine scoringEngine;
    private final MatchExplanationService matchExplanationService;
    private final MatchingProperties properties;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;
    private final MatchCacheService matchCacheService;
    private final MatchAccessPolicy accessPolicy;
    private final MatchScoringInputLoader scoringInputLoader;
    private final SkillEvidenceResolver evidenceResolver;
    private final SkillImpactCalculator impactCalculator;
    private final AuditLogService auditLogService;

    /*
     * Lưu ý về transaction (P1a): matchResumeWithJd / matchResumeWithJdInternal / getSemanticSimilarity
     * CỐ Ý không có @Transactional. Các bước gọi embedding (VectorStore) và LLM (explanation) mất vài giây;
     * nếu chạy trong transaction thì mỗi request giữ 1 connection DB suốt thời gian đó (pool chỉ có 10).
     * Mỗi lời gọi repository tự chạy trong transaction ngắn của riêng nó; bước ghi duy nhất (save MatchResult)
     * là atomic và đã xử lý tranh chấp ghi đồng thời qua unique constraint.
     */
    @Override
    public MatchResponse matchResumeWithJd(MatchRequest request) {
        log.info("Initiating match calculation: resumeId={}, jdId={}", request.getResumeId(), request.getJdId());

        User currentUser = securityUtils.getAuthenticatedUser();

        // 1. Verify resume, JD and access to the (resume, JD) pair
        Resume resume = resumeLookupService.findById(request.getResumeId())
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + request.getResumeId()));
        JobDescription jd = jdLookupService.findById(request.getJdId())
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + request.getJdId()));

        accessPolicy.assertCanAccessPair(currentUser, resume, jd, "match this resume");

        return matchResumeWithJdInternal(request.getResumeId(), request.getJdId());
    }

    @Override
    public MatchResponse matchResumeWithJdInternal(Long resumeId, Long jdId) {
        log.info("Initiating internal match calculation: resumeId={}, jdId={}", resumeId, jdId);

        Resume resume = resumeLookupService.findById(resumeId)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + resumeId));

        if (resume.getStatus() != ResumeStatus.READY || !StringUtils.hasText(resume.getParsedJson())) {
            throw new AppException(ErrorCode.INVALID_INPUT,
                    "Resume must be fully parsed (status READY) before matching. Current status: " + resume.getStatus());
        }

        // 2. Verify target Job Description
        JobDescription jd = jdLookupService.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        // N3: JD có trọng số riêng thì phiên bản khác (khóa cache / DB khác)
        String formulaVersion = scoringEngine.formulaVersion(ScoringEngine.customWeights(jd));

        // 3. Check Redis cache first (Graceful degradation: fallback if miss or Redis offline)
        Optional<MatchResponse> cachedOpt = matchCacheService.get(resume.getId(), jd.getId(), formulaVersion);
        if (cachedOpt.isPresent()) {
            log.info("Redis CACHE HIT: returning cached match response for resumeId={}, jdId={}, formulaVersion={}",
                    resume.getId(), jd.getId(), formulaVersion);
            return cachedOpt.get();
        }

        // 4. Check for existing idempotent match result in database
        Optional<MatchResult> existingOpt = matchResultRepository.findByResumeIdAndJdIdAndFormulaVersion(
                resume.getId(), jd.getId(), formulaVersion
        );
        if (existingOpt.isPresent()) {
            log.info("DB HIT: returning existing match result id={} for resumeId={}, jdId={}, formulaVersion={}",
                    existingOpt.get().getId(), resume.getId(), jd.getId(), formulaVersion);
            MatchResponse response = toMatchResponse(existingOpt.get(), resume, jd);
            matchCacheService.put(resume.getId(), jd.getId(), formulaVersion, response);
            return response;
        }

        // 4. Calculate semantic similarity via Spring AI VectorStore
        Double rawSemanticScore = vectorStoreService.calculateSimilarity(resume.getId(), jd.getRawText(),
                properties.getSemanticAggregation().getTopChunks());

        // 5. Load normalized candidate / JD skills and build the deterministic scoring input
        ScoringInput input = scoringInputLoader.load(resume, jd, rawSemanticScore);
        ScoringResult scoringResult = scoringEngine.calculateScore(input);

        // 8. Generate transparent, anti-hallucination explanation via LLM with guardrail protection
        // N9/A7: bằng chứng skill (chỉ hiển thị, không đổi điểm) + thứ tự ưu tiên skill còn thiếu cho lời giải thích
        Map<String, SkillEvidenceView> evidence = evidenceResolver.resolve(input, scoringResult);
        ExplanationContext explanationContext = new ExplanationContext(
                evidence, impactCalculator.computeImpacts(input, scoringResult));
        MatchExplanationDto explanation = matchExplanationService.generateExplanation(
                jd.getTitle(), scoringResult, explanationContext);

        // 9. Persist MatchResult entity
        MatchBreakdownDto breakdownDto = MatchBreakdownDto.builder()
                .scoreBreakdown(scoringResult.getBreakdown())
                .matched(scoringResult.getMatched())
                .partial(scoringResult.getPartial())
                .missing(scoringResult.getMissing())
                .weightsUsed(scoringResult.getWeightsUsed())
                .evidence(evidence)
                .build();

        String breakdownJson;
        String explanationJson;
        try {
            breakdownJson = objectMapper.writeValueAsString(breakdownDto);
            explanationJson = objectMapper.writeValueAsString(explanation);
        } catch (Exception e) {
            log.error("Failed to serialize breakdown or explanation to JSON for resumeId={}, jdId={}", resume.getId(), jd.getId(), e);
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Failed to persist match details: " + e.getMessage());
        }

        MatchResult matchResult = MatchResult.builder()
                .resumeId(resume.getId())
                .jdId(jd.getId())
                .score(scoringResult.getScore())
                .breakdown(breakdownJson)
                .explanation(explanationJson)
                .formulaVersion(formulaVersion)
                .build();

        try {
            matchResult = matchResultRepository.save(matchResult);
            log.info("Persisted new MatchResult: id={}, score={}, resumeId={}, jdId={}",
                    matchResult.getId(), matchResult.getScore(), resume.getId(), jd.getId());
        } catch (DataIntegrityViolationException ex) {
            log.info("Concurrent insert detected for resumeId={}, jdId={}, formulaVersion={}. Retrieving existing match.",
                    resume.getId(), jd.getId(), formulaVersion);
            matchResult = matchResultRepository.findByResumeIdAndJdIdAndFormulaVersion(
                    resume.getId(), jd.getId(), formulaVersion
            ).orElseThrow(() -> ex);
        }

        MatchResponse response = toMatchResponse(matchResult, resume, jd, breakdownDto, explanation);
        matchCacheService.put(resume.getId(), jd.getId(), formulaVersion, response);
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long id) {
        MatchResult matchResult = matchResultRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_NOT_FOUND, "Match result not found with id: " + id));

        Resume resume = resumeLookupService.findById(matchResult.getResumeId()).orElse(null);
        JobDescription jd = jdLookupService.findById(matchResult.getJdId()).orElse(null);

        User currentUser = securityUtils.getAuthenticatedUser();
        accessPolicy.assertCanAccessPair(currentUser, resume, jd, "view this match result");

        return toMatchResponse(matchResult, resume, jd);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<MatchResponse> getMyMatches(int page, int size) {
        User currentUser = securityUtils.getAuthenticatedUser();
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        int safePage = Math.max(page, 1);
        // P4b: phân trang + chọn kết quả mới nhất mỗi cặp (CV, JD) ngay trong DB
        Page<MatchResult> matchPage = matchResultRepository.findLatestByResumeOwner(
                currentUser.getId(), PageRequest.of(safePage - 1, safeSize));
        List<MatchResult> matches = matchPage.getContent();
        if (matches.isEmpty()) {
            return PageResponse.<MatchResponse>builder()
                    .page(safePage).size(safeSize)
                    .totalElements(matchPage.getTotalElements()).totalPages(matchPage.getTotalPages())
                    .items(List.of()).build();
        }

        // Batch fetch Resumes and JDs to avoid N+1 queries
        Set<Long> resumeIds = matches.stream().map(MatchResult::getResumeId).collect(Collectors.toSet());
        Set<Long> jdIds = matches.stream().map(MatchResult::getJdId).collect(Collectors.toSet());

        Map<Long, Resume> resumeMap = resumeLookupService.findAllById(resumeIds).stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));
        Map<Long, JobDescription> jdMap = jdLookupService.findAllById(jdIds).stream()
                .collect(Collectors.toMap(JobDescription::getId, Function.identity()));

        List<MatchResponse> items = matches.stream()
                .map(m -> toMatchResponse(m, resumeMap.get(m.getResumeId()), jdMap.get(m.getJdId())))
                .toList();
        return PageResponse.<MatchResponse>builder()
                .page(safePage)
                .size(safeSize)
                .totalElements(matchPage.getTotalElements())
                .totalPages(matchPage.getTotalPages())
                .items(items)
                .build();
    }

    @Override
    @Transactional
    public void deleteMatch(Long id) {
        MatchResult matchResult = matchResultRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_NOT_FOUND, "Match result not found with id: " + id));

        // Chỉ chủ sở hữu CV hoặc ADMIN được xóa (recruiter xem được match của ứng viên đã apply nhưng không được xóa)
        User currentUser = securityUtils.getAuthenticatedUser();
        Resume resume = resumeLookupService.findById(matchResult.getResumeId()).orElse(null);
        accessPolicy.assertResumeOwnerOrAdmin(currentUser, resume, null, "delete this match result");

        // Invalidate Redis cache for this match
        matchCacheService.evict(matchResult.getResumeId(), matchResult.getJdId(), matchResult.getFormulaVersion());

        matchResultRepository.delete(matchResult);
        auditLogService.record(AuditAction.MATCH_DELETED, "MATCH_RESULT", matchResult.getId(),
                Map.of("resumeId", matchResult.getResumeId(), "jdId", matchResult.getJdId()));
        log.info("Deleted match result id={} and evicted cache by userId={}", id, currentUser.getId());
    }

    @Override
    public SemanticSimilarityResponse getSemanticSimilarity(Long resumeId, Long jdId) {
        Resume resume = resumeLookupService.findById(resumeId)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + resumeId));
        JobDescription jd = jdLookupService.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        accessPolicy.assertCanAccessPair(securityUtils.getAuthenticatedUser(), resume, jd, "compare this resume");

        // null = chưa có vector cho CV/JD: trả về null thay vì điểm giả (F1a)
        Double rawScore = vectorStoreService.calculateSimilarity(resumeId, jd.getRawText(),
                properties.getSemanticAggregation().getTopChunks());
        Integer calibratedScore = rawScore != null ? (int) Math.round(rawScore * 100) : null;

        return SemanticSimilarityResponse.builder()
                .resumeId(resumeId)
                .jdId(jdId)
                .jdTitle(jd.getTitle())
                .resumeFilename(resume.getOriginalFilename())
                .rawSimilarityScore(rawScore)
                .calibratedScore(calibratedScore)
                .build();
    }

    private MatchResponse toMatchResponse(MatchResult match, Resume resume, JobDescription jd) {
        MatchBreakdownDto breakdownDto = null;
        if (StringUtils.hasText(match.getBreakdown())) {
            try {
                breakdownDto = JsonColumns.read(objectMapper, match.getBreakdown(), MatchBreakdownDto.class);
            } catch (Exception e) {
                log.warn("Failed to deserialize breakdown JSON for match id: {}", match.getId(), e);
            }
        }

        MatchExplanationDto explanationDto = null;
        if (StringUtils.hasText(match.getExplanation())) {
            try {
                explanationDto = JsonColumns.read(objectMapper, match.getExplanation(), MatchExplanationDto.class);
            } catch (Exception e) {
                log.warn("Failed to deserialize explanation JSON for match id: {}", match.getId(), e);
            }
        }

        return toMatchResponse(match, resume, jd, breakdownDto, explanationDto);
    }

    private MatchResponse toMatchResponse(MatchResult match, Resume resume, JobDescription jd,
                                          MatchBreakdownDto breakdown, MatchExplanationDto explanation) {
        return MatchResponse.builder()
                .id(match.getId())
                .resumeId(match.getResumeId())
                .resumeFilename(resume != null ? resume.getOriginalFilename() : null)
                .jdId(match.getJdId())
                .jdTitle(jd != null ? jd.getTitle() : null)
                .score(match.getScore())
                .breakdown(breakdown != null ? breakdown.getScoreBreakdown() : null)
                .explanation(explanation)
                .matchedSkills(breakdown != null && breakdown.getMatched() != null ? breakdown.getMatched() : Collections.emptyList())
                .partialSkills(breakdown != null && breakdown.getPartial() != null ? breakdown.getPartial() : Collections.emptyList())
                .missingSkills(breakdown != null && breakdown.getMissing() != null ? breakdown.getMissing() : Collections.emptyList())
                .weightsUsed(breakdown != null && breakdown.getWeightsUsed() != null ? breakdown.getWeightsUsed() : Collections.emptyMap())
                .skillEvidence(breakdown != null && breakdown.getEvidence() != null ? breakdown.getEvidence() : Collections.emptyMap())
                .claimedSkills(readClaimedSkills(match))
                .scoreWithClaims(match.getClaimedScore())
                .formulaVersion(match.getFormulaVersion())
                .createdAt(match.getCreatedAt())
                .updatedAt(match.getUpdatedAt())
                .build();
    }

    private List<String> readClaimedSkills(MatchResult match) {
        if (!StringUtils.hasText(match.getClaimedSkills())) {
            return Collections.emptyList();
        }
        try {
            return JsonColumns.read(objectMapper, match.getClaimedSkills(),
                    objectMapper.getTypeFactory().constructCollectionType(List.class, String.class));
        } catch (Exception e) {
            log.warn("Failed to deserialize claimed skills for match id: {}", match.getId(), e);
            return Collections.emptyList();
        }
    }
}
