package com.screenly.matching.service;

import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.dto.response.SkillImpact;
import com.screenly.skill.entity.Skill;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Tính mức tăng điểm nếu ứng viên có thêm từng skill của JD mà họ chưa khớp hoàn toàn.
 * Dùng chung cho What-If Simulator (N1) và lời giải thích AI (A7) để hai nơi luôn khớp nhau.
 * Chỉ dùng ScoringEngine, không gọi LLM hay embedding.
 */
@Component
@RequiredArgsConstructor
public class SkillImpactCalculator {

    /** Một skill của JD mà ứng viên chưa khớp hoàn toàn. */
    public record Target(Skill skill, SkillRequirementType requirement) {}

    private final ScoringEngine scoringEngine;

    /** Skill bắt buộc trước, ưu tiên sau; key là tên chữ thường. */
    public Map<String, Target> findTargets(ScoringInput base, ScoringResult baseline) {
        Set<String> matched = baseline.getMatched().stream()
                .map(SkillImpactCalculator::key)
                .collect(Collectors.toSet());
        Map<String, Target> targets = new LinkedHashMap<>();
        addTargets(targets, base.getJdRequiredSkills(), SkillRequirementType.REQUIRED, matched);
        addTargets(targets, base.getJdPreferredSkills(), SkillRequirementType.PREFERRED, matched);
        return targets;
    }

    /** Mức tăng điểm của từng skill chưa khớp, sắp giảm dần (bằng nhau thì skill bắt buộc trước). */
    public List<SkillImpact> computeImpacts(ScoringInput base, ScoringResult baseline) {
        Set<String> partialNames = baseline.getPartial().stream()
                .map(PartialMatch::getJd)
                .map(SkillImpactCalculator::key)
                .collect(Collectors.toSet());

        List<SkillImpact> impacts = new ArrayList<>();
        for (Target target : findTargets(base, baseline).values()) {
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
        return impacts;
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

    static String key(String skillName) {
        return skillName == null ? "" : skillName.trim().toLowerCase(Locale.ROOT);
    }
}
