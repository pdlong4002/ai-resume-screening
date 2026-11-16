package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.dto.response.SemanticSimilarityResponse;
import com.screenly.matching.config.MatchingProperties;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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

    private final MatchResultRepository matchResultRepository;
    private final ResumeRepository resumeRepository;
    private final JobDescriptionRepository jdRepository;
    private final ResumeSkillRepository resumeSkillRepository;
    private final JdSkillRepository jdSkillRepository;
    private final SkillRepository skillRepository;
    private final VectorStoreService vectorStoreService;
    private final ScoringEngine scoringEngine;
    private final MatchExplanationService matchExplanationService;
    private final MatchingProperties properties;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;
    private final MatchCacheService matchCacheService;
    private final JobDescriptionService jobDescriptionService;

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
        Resume resume = resumeRepository.findById(request.getResumeId())
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + request.getResumeId()));
        JobDescription jd = jdRepository.findById(request.getJdId())
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + request.getJdId()));

        assertCanAccessPair(currentUser, resume, jd, "match this resume");

        return matchResumeWithJdInternal(request.getResumeId(), request.getJdId());
    }

    @Override
    public MatchResponse matchResumeWithJdInternal(Long resumeId, Long jdId) {
        log.info("Initiating internal match calculation: resumeId={}, jdId={}", resumeId, jdId);

        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + resumeId));

        if (resume.getStatus() != ResumeStatus.READY || !StringUtils.hasText(resume.getParsedJson())) {
            throw new AppException(ErrorCode.INVALID_INPUT,
                    "Resume must be fully parsed (status READY) before matching. Current status: " + resume.getStatus());
        }

        // 2. Verify target Job Description
        JobDescription jd = jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        String formulaVersion = StringUtils.hasText(properties.getFormulaVersion()) ? properties.getFormulaVersion() : "v1";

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
        Double rawSemanticScore = vectorStoreService.calculateSimilarity(resume.getId(), jd.getRawText());

        // 5. Fetch candidate normalized skills
        List<ResumeSkill> resumeSkills = resumeSkillRepository.findByResumeId(resume.getId());
        List<Long> skillIds = resumeSkills.stream().map(ResumeSkill::getSkillId).toList();
        List<Skill> candidateSkills = skillIds.isEmpty() ? Collections.emptyList() : skillRepository.findAllById(skillIds);

        // 6. Fetch JD required and preferred skills
        List<JdSkill> jdSkills = jdSkillRepository.findByJdId(jd.getId());
        List<Long> reqIds = jdSkills.stream()
                .filter(js -> js.getType() == SkillRequirementType.REQUIRED)
                .map(JdSkill::getSkillId)
                .toList();
        List<Skill> jdReqSkills = reqIds.isEmpty() ? Collections.emptyList() : skillRepository.findAllById(reqIds);

        List<Long> prefIds = jdSkills.stream()
                .filter(js -> js.getType() == SkillRequirementType.PREFERRED)
                .map(JdSkill::getSkillId)
                .toList();
        List<Skill> jdPrefSkills = prefIds.isEmpty() ? Collections.emptyList() : skillRepository.findAllById(prefIds);

        // 7. Deterministic 4-component calculation via ScoringEngine
        ScoringInput input = scoringEngine.buildInput(resume, jd, rawSemanticScore, candidateSkills, jdReqSkills, jdPrefSkills);
        ScoringResult scoringResult = scoringEngine.calculateScore(input);

        // 8. Generate transparent, anti-hallucination explanation via LLM with guardrail protection
        MatchExplanationDto explanation = matchExplanationService.generateExplanation(jd.getTitle(), scoringResult);

        // 9. Persist MatchResult entity
        MatchBreakdownDto breakdownDto = MatchBreakdownDto.builder()
                .scoreBreakdown(scoringResult.getBreakdown())
                .matched(scoringResult.getMatched())
                .partial(scoringResult.getPartial())
                .missing(scoringResult.getMissing())
                .weightsUsed(scoringResult.getWeightsUsed())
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

        Resume resume = resumeRepository.findById(matchResult.getResumeId()).orElse(null);
        JobDescription jd = jdRepository.findById(matchResult.getJdId()).orElse(null);

        User currentUser = securityUtils.getAuthenticatedUser();
        assertCanAccessPair(currentUser, resume, jd, "view this match result");

        return toMatchResponse(matchResult, resume, jd);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MatchResponse> getMyMatches() {
        User currentUser = securityUtils.getAuthenticatedUser();
        List<MatchResult> matches = matchResultRepository.findByResumeOwnerIdOrderByCreatedAtDesc(currentUser.getId());
        if (matches.isEmpty()) {
            return Collections.emptyList();
        }

        // Batch fetch Resumes and JDs to avoid N+1 queries
        Set<Long> resumeIds = matches.stream().map(MatchResult::getResumeId).collect(Collectors.toSet());
        Set<Long> jdIds = matches.stream().map(MatchResult::getJdId).collect(Collectors.toSet());

        Map<Long, Resume> resumeMap = resumeRepository.findAllById(resumeIds).stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));
        Map<Long, JobDescription> jdMap = jdRepository.findAllById(jdIds).stream()
                .collect(Collectors.toMap(JobDescription::getId, Function.identity()));

        return matches.stream()
                .map(m -> toMatchResponse(m, resumeMap.get(m.getResumeId()), jdMap.get(m.getJdId())))
                .toList();
    }

    @Override
    @Transactional
    public void deleteMatch(Long id) {
        MatchResult matchResult = matchResultRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_NOT_FOUND, "Match result not found with id: " + id));

        // Chỉ chủ sở hữu CV hoặc ADMIN được xóa (recruiter xem được match của ứng viên đã apply nhưng không được xóa)
        User currentUser = securityUtils.getAuthenticatedUser();
        if (currentUser.getRole() != Role.ADMIN) {
            Resume resume = resumeRepository.findById(matchResult.getResumeId()).orElse(null);
            if (resume == null || !Objects.equals(resume.getOwnerId(), currentUser.getId())) {
                log.warn("Access denied: userId={} attempted to delete matchId={} without owning the resume",
                        currentUser.getId(), id);
                throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to delete this match result");
            }
        }

        // Invalidate Redis cache for this match
        matchCacheService.evict(matchResult.getResumeId(), matchResult.getJdId(), matchResult.getFormulaVersion());

        matchResultRepository.delete(matchResult);
        log.info("Deleted match result id={} and evicted cache by userId={}", id, currentUser.getId());
    }

    @Override
    public SemanticSimilarityResponse getSemanticSimilarity(Long resumeId, Long jdId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + resumeId));
        JobDescription jd = jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        assertCanAccessPair(securityUtils.getAuthenticatedUser(), resume, jd, "compare this resume");

        // null = chưa có vector cho CV/JD: trả về null thay vì điểm giả (F1a)
        Double rawScore = vectorStoreService.calculateSimilarity(resumeId, jd.getRawText());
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

    /**
     * Quy tắc truy cập một cặp (CV, JD), dùng chung cho tạo / xem match và similarity (F4, F13):
     * <ul>
     *   <li>ADMIN: luôn được phép.</li>
     *   <li>Chủ sở hữu CV (candidate với CV của mình, recruiter với CV upload trong screening): được phép.</li>
     *   <li>RECRUITER: được phép nếu sở hữu JD <b>và</b> CV đó đã được dùng để ứng tuyển vào JD.</li>
     *   <li>Còn lại: 403.</li>
     * </ul>
     */
    private void assertCanAccessPair(User user, Resume resume, JobDescription jd, String action) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (resume != null && Objects.equals(resume.getOwnerId(), user.getId())) {
            return;
        }
        if (user.getRole() == Role.RECRUITER
                && resume != null && jd != null
                && Objects.equals(jd.getOwnerId(), user.getId())
                && jobDescriptionService.hasApplicationWithResume(jd.getId(), resume.getId())) {
            return;
        }
        log.warn("Access denied: userId={} role={} attempted to {} (resumeId={}, jdId={})",
                user.getId(), user.getRole(),
                action,
                resume != null ? resume.getId() : null,
                jd != null ? jd.getId() : null);
        throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to " + action);
    }

    private MatchResponse toMatchResponse(MatchResult match, Resume resume, JobDescription jd) {
        MatchBreakdownDto breakdownDto = null;
        if (StringUtils.hasText(match.getBreakdown())) {
            try {
                breakdownDto = objectMapper.readValue(match.getBreakdown(), MatchBreakdownDto.class);
            } catch (Exception e) {
                log.warn("Failed to deserialize breakdown JSON for match id: {}", match.getId(), e);
            }
        }

        MatchExplanationDto explanationDto = null;
        if (StringUtils.hasText(match.getExplanation())) {
            try {
                explanationDto = objectMapper.readValue(match.getExplanation(), MatchExplanationDto.class);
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
                .formulaVersion(match.getFormulaVersion())
                .createdAt(match.getCreatedAt())
                .updatedAt(match.getUpdatedAt())
                .build();
    }
}
