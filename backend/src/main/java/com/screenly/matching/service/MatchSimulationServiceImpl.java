package com.screenly.matching.service;

import com.screenly.audit.service.AuditLogService;
import com.screenly.audit.enums.AuditAction;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.auth.entity.User;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.common.utils.JsonColumns;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.dto.response.SimulationResponse;
import com.screenly.matching.dto.response.SkillImpact;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.skill.entity.Skill;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * What-If Simulator và claim skill (N1).
 * <p>
 * Mọi con số đều do {@link ScoringEngine} tính lại trên đúng dữ liệu của match (không gọi LLM, không gọi embedding:
 * điểm semantic lấy lại từ breakdown đã lưu). Điểm chính thức của match không bao giờ bị thay đổi ở đây.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MatchSimulationServiceImpl implements MatchSimulationService {

    private final MatchResultRepository matchResultRepository;
    private final ResumeRepository resumeRepository;
    private final JobDescriptionRepository jdRepository;
    private final ScoringEngine scoringEngine;
    private final MatchScoringInputLoader scoringInputLoader;
    private final MatchAccessPolicy accessPolicy;
    private final MatchCacheService matchCacheService;
    private final FindAuthenticatedUser securityUtils;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    /** Dữ liệu đã nạp của một match. */
    private record MatchContext(MatchResult match, Resume resume, JobDescription jd, ScoringInput baseInput) {}

    /** Một skill của JD mà ứng viên chưa khớp hoàn toàn. */
    private record Target(Skill skill, SkillRequirementType requirement) {}

    @Override
    public SimulationResponse simulate(Long matchId, List<String> skills) {
        MatchContext ctx = loadContext(matchId);
        accessPolicy.assertCanAccessPair(securityUtils.getAuthenticatedUser(), ctx.resume(), ctx.jd(), "simulate this match");
        return buildResponse(ctx, skills);
    }

    @Override
    public SimulationResponse updateClaimedSkills(Long matchId, List<String> skills) {
        MatchContext ctx = loadContext(matchId);
        User user = securityUtils.getAuthenticatedUser();
        accessPolicy.assertResumeOwnerOrAdmin(user, ctx.resume(), ctx.jd(), "claim skills on this match");

        SimulationResponse response = buildResponse(ctx, skills);
        List<String> claimed = response.getSelectedSkills();

        MatchResult match = ctx.match();
        match.setClaimedSkills(claimed.isEmpty() ? null : toJson(claimed));
        match.setClaimedScore(claimed.isEmpty() ? null : response.getSimulatedScore());
        matchResultRepository.save(match);
        auditLogService.record(AuditAction.MATCH_SKILLS_CLAIMED, "MATCH_RESULT", match.getId(),
                Map.of("claimedSkills", claimed, "scoreWithClaims", String.valueOf(match.getClaimedScore())));
        // MatchResponse trong cache có claimedSkills cũ
        matchCacheService.evict(match.getResumeId(), match.getJdId(), match.getFormulaVersion());

        log.info("User {} updated claimed skills on match {}: {} skill(s), scoreWithClaims={}",
                user.getId(), matchId, claimed.size(), match.getClaimedScore());

        response.setClaimedSkills(claimed);
        response.setSkillImpacts(markClaimed(response.getSkillImpacts(), claimed));
        return response;
    }

    private MatchContext loadContext(Long matchId) {
        MatchResult match = matchResultRepository.findById(matchId)
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_NOT_FOUND, "Match result not found with id: " + matchId));
        Resume resume = resumeRepository.findById(match.getResumeId())
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + match.getResumeId()));
        JobDescription jd = jdRepository.findById(match.getJdId())
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + match.getJdId()));

        ScoringInput baseInput = scoringInputLoader.load(resume, jd, null);
        // Dùng lại điểm semantic đã lưu thay vì gọi lại embedding (null = "không áp dụng")
        Integer storedSemantic = readStoredSemantic(match);
        baseInput.setSemanticComponentOverride(storedSemantic != null ? storedSemantic.doubleValue() : null);
        return new MatchContext(match, resume, jd, baseInput);
    }

    private SimulationResponse buildResponse(MatchContext ctx, List<String> requestedSkills) {
        ScoringInput base = ctx.baseInput();
        ScoringResult baseline = scoringEngine.calculateScore(base);

        Map<String, Target> targets = findTargets(base, baseline);
        List<Skill> selected = resolveRequested(requestedSkills, targets);
        List<String> claimed = readClaimedSkills(ctx.match());

        Set<String> partialNames = baseline.getPartial().stream()
                .map(PartialMatch::getJd)
                .map(MatchSimulationServiceImpl::key)
                .collect(Collectors.toSet());

        List<SkillImpact> impacts = new ArrayList<>();
        for (Target target : targets.values()) {
            int score = scoringEngine.calculateScore(
                    scoringEngine.withAdditionalSkills(base, List.of(target.skill()))).getScore();
            String name = target.skill().getCanonicalName();
            impacts.add(SkillImpact.builder()
                    .skill(name)
                    .requirement(target.requirement().name())
                    .currentStatus(partialNames.contains(key(name)) ? "PARTIAL" : "MISSING")
                    .gain(score - baseline.getScore())
                    .build());
        }
        impacts.sort(Comparator.comparing(SkillImpact::getGain, Comparator.reverseOrder())
                .thenComparing(i -> SkillRequirementType.REQUIRED.name().equals(i.getRequirement()) ? 0 : 1)
                .thenComparing(SkillImpact::getSkill, String.CASE_INSENSITIVE_ORDER));

        ScoringResult simulated = selected.isEmpty()
                ? baseline
                : scoringEngine.calculateScore(scoringEngine.withAdditionalSkills(base, selected));

        return SimulationResponse.builder()
                .matchId(ctx.match().getId())
                .officialScore(ctx.match().getScore())
                .currentScore(baseline.getScore())
                .simulatedScore(simulated.getScore())
                .delta(simulated.getScore() - baseline.getScore())
                .selectedSkills(selected.stream().map(Skill::getCanonicalName).toList())
                .simulatedBreakdown(simulated.getBreakdown())
                .weightsUsed(simulated.getWeightsUsed())
                .skillImpacts(markClaimed(impacts, claimed))
                .claimedSkills(claimed)
                .build();
    }

    /** Các skill của JD (bắt buộc trước, ưu tiên sau) mà ứng viên chưa khớp hoàn toàn. */
    private static Map<String, Target> findTargets(ScoringInput base, ScoringResult baseline) {
        Set<String> matched = baseline.getMatched().stream()
                .map(MatchSimulationServiceImpl::key)
                .collect(Collectors.toSet());
        Map<String, Target> targets = new LinkedHashMap<>();
        addTargets(targets, base.getJdRequiredSkills(), SkillRequirementType.REQUIRED, matched);
        addTargets(targets, base.getJdPreferredSkills(), SkillRequirementType.PREFERRED, matched);
        return targets;
    }

    private static void addTargets(Map<String, Target> targets, List<Skill> skills,
                                   SkillRequirementType type, Set<String> matched) {
        if (skills == null) {
            return;
        }
        for (Skill skill : skills) {
            String k = key(skill.getCanonicalName());
            if (!matched.contains(k)) {
                targets.putIfAbsent(k, new Target(skill, type));
            }
        }
    }

    private static List<Skill> resolveRequested(List<String> requested, Map<String, Target> targets) {
        if (requested == null || requested.isEmpty()) {
            return List.of();
        }
        Map<String, Skill> selected = new LinkedHashMap<>();
        for (String name : requested) {
            if (!StringUtils.hasText(name)) {
                continue;
            }
            Target target = targets.get(key(name));
            if (target == null) {
                throw new AppException(ErrorCode.INVALID_INPUT,
                        "'" + name.trim() + "' is not a missing or partially matched skill of this job description");
            }
            selected.putIfAbsent(key(name), target.skill());
        }
        return new ArrayList<>(selected.values());
    }

    private static List<SkillImpact> markClaimed(List<SkillImpact> impacts, List<String> claimed) {
        Set<String> claimedKeys = claimed.stream().map(MatchSimulationServiceImpl::key).collect(Collectors.toSet());
        impacts.forEach(i -> i.setClaimed(claimedKeys.contains(key(i.getSkill()))));
        return impacts;
    }

    private Integer readStoredSemantic(MatchResult match) {
        if (!StringUtils.hasText(match.getBreakdown())) {
            return null;
        }
        try {
            MatchBreakdownDto dto = JsonColumns.read(objectMapper, match.getBreakdown(), MatchBreakdownDto.class);
            return dto.getScoreBreakdown() != null ? dto.getScoreBreakdown().getSemantic() : null;
        } catch (JsonProcessingException e) {
            log.warn("Failed to read stored breakdown for match {}", match.getId());
            return null;
        }
    }

    private List<String> readClaimedSkills(MatchResult match) {
        if (!StringUtils.hasText(match.getClaimedSkills())) {
            return new ArrayList<>();
        }
        try {
            return JsonColumns.read(objectMapper, match.getClaimedSkills(),
                    objectMapper.getTypeFactory().constructCollectionType(List.class, String.class));
        } catch (JsonProcessingException e) {
            log.warn("Failed to read claimed skills for match {}", match.getId());
            return new ArrayList<>();
        }
    }

    private String toJson(List<String> values) {
        try {
            return objectMapper.writeValueAsString(values);
        } catch (JsonProcessingException e) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION, "Failed to store claimed skills");
        }
    }

    private static String key(String skillName) {
        return skillName == null ? "" : skillName.trim().toLowerCase(Locale.ROOT);
    }

}
