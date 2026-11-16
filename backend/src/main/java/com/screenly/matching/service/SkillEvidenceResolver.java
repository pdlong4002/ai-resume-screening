package com.screenly.matching.service;

import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ProjectDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillEvidenceDto;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.matching.dto.response.SkillEvidenceView.Strength;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillFuzzyMatcher;
import com.screenly.skill.service.SkillService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Gắn bằng chứng và độ mạnh cho từng skill khớp của một match (N9, G20).
 * <p>
 * Độ mạnh: WORK (dùng trong công việc) &gt; PROJECT (dùng trong dự án) &gt; LISTED (chỉ liệt kê).
 * Lấy từ đoạn trích đã kiểm tra trong CV ({@code skillEvidence}); nếu không có đoạn trích thì dựa vào
 * {@code technologies} của kinh nghiệm / dự án. Tên skill được so khớp qua tên chuẩn + alias + fuzzy (chỉ đọc).
 * Kết quả chỉ để hiển thị và giải thích, KHÔNG ảnh hưởng điểm.
 */
@Component
@RequiredArgsConstructor
public class SkillEvidenceResolver {

    static final int MAX_QUOTES = 2;

    private final SkillService skillService;

    public Map<String, SkillEvidenceView> resolve(ScoringInput input, ScoringResult result) {
        ResumeStructuredData data = input.getResumeStructuredData();
        if (data == null || result == null) {
            return Map.of();
        }

        Map<String, Skill> jdSkillsByName = Stream.concat(
                        nullSafe(input.getJdRequiredSkills()).stream(), nullSafe(input.getJdPreferredSkills()).stream())
                .collect(Collectors.toMap(s -> key(s.getCanonicalName()), Function.identity(), (a, b) -> a));
        Map<String, Skill> candidateSkillsByName = nullSafe(input.getCandidateSkills()).stream()
                .collect(Collectors.toMap(s -> key(s.getCanonicalName()), Function.identity(), (a, b) -> a));

        // Skill cần tìm bằng chứng: JD skill khớp hoàn toàn, và skill liên quan của ứng viên với khớp một phần
        Map<String, Skill> targets = new LinkedHashMap<>();
        Map<String, String> viaByJdSkill = new LinkedHashMap<>();
        for (String matched : nullSafe(result.getMatched())) {
            Skill skill = jdSkillsByName.get(key(matched));
            if (skill != null) {
                targets.put(matched, skill);
            }
        }
        for (PartialMatch partial : nullSafe(result.getPartial())) {
            Skill candidateSkill = candidateSkillsByName.get(key(partial.getCandidateHas()));
            if (candidateSkill != null) {
                targets.put(partial.getJd(), candidateSkill);
                viaByJdSkill.put(partial.getJd(), partial.getCandidateHas());
            }
        }
        if (targets.isEmpty()) {
            return Map.of();
        }

        Map<Long, List<String>> aliases = skillService.getAliasesBySkillIds(
                targets.values().stream().map(Skill::getId).filter(Objects::nonNull).toList());

        Map<String, SkillEvidenceView> evidence = new LinkedHashMap<>();
        targets.forEach((jdSkillName, skill) -> {
            List<SkillFuzzyMatcher.Entry> names = namesOf(skill, aliases);
            evidence.put(jdSkillName, SkillEvidenceView.builder()
                    .strength(strengthOf(data, names))
                    .quotes(quotesFor(data, names))
                    .via(viaByJdSkill.get(jdSkillName))
                    .build());
        });
        return evidence;
    }

    private static List<SkillFuzzyMatcher.Entry> namesOf(Skill skill, Map<Long, List<String>> aliases) {
        List<SkillFuzzyMatcher.Entry> names = new ArrayList<>();
        names.add(new SkillFuzzyMatcher.Entry(skill.getCanonicalName(), 1L));
        for (String alias : aliases.getOrDefault(skill.getId(), List.of())) {
            names.add(new SkillFuzzyMatcher.Entry(alias, 1L));
        }
        return names;
    }

    private static boolean mentions(String rawName, List<SkillFuzzyMatcher.Entry> names) {
        return rawName != null && SkillFuzzyMatcher.findBestMatch(rawName, names).isPresent();
    }

    private static List<SkillEvidenceDto> evidenceFor(ResumeStructuredData data, List<SkillFuzzyMatcher.Entry> names) {
        return nullSafe(data.skillEvidence()).stream()
                .filter(e -> mentions(e.skill(), names))
                .toList();
    }

    private static Strength strengthOf(ResumeStructuredData data, List<SkillFuzzyMatcher.Entry> names) {
        List<SkillEvidenceDto> found = evidenceFor(data, names);
        if (found.stream().anyMatch(e -> "WORK".equals(e.source()))) {
            return Strength.WORK;
        }
        boolean inWorkTech = nullSafe(data.experience()).stream()
                .map(ExperienceDto::technologies)
                .flatMap(t -> nullSafe(t).stream())
                .anyMatch(t -> mentions(t, names));
        if (inWorkTech) {
            return Strength.WORK;
        }
        if (found.stream().anyMatch(e -> "PROJECT".equals(e.source()))) {
            return Strength.PROJECT;
        }
        boolean inProjectTech = nullSafe(data.projects()).stream()
                .map(ProjectDto::technologies)
                .flatMap(t -> nullSafe(t).stream())
                .anyMatch(t -> mentions(t, names));
        return inProjectTech ? Strength.PROJECT : Strength.LISTED;
    }

    /** Ưu tiên đoạn trích cho thấy skill được dùng (WORK, PROJECT) hơn đoạn chỉ liệt kê. */
    private static List<String> quotesFor(ResumeStructuredData data, List<SkillFuzzyMatcher.Entry> names) {
        return evidenceFor(data, names).stream()
                .sorted(Comparator.comparingInt(e -> sourceRank(e.source())))
                .map(SkillEvidenceDto::quote)
                .distinct()
                .limit(MAX_QUOTES)
                .toList();
    }

    private static int sourceRank(String source) {
        return switch (source == null ? "" : source) {
            case "WORK" -> 0;
            case "PROJECT" -> 1;
            case "SKILLS" -> 2;
            default -> 3;
        };
    }

    private static String key(String name) {
        return name == null ? "" : name.trim().toLowerCase(Locale.ROOT);
    }

    private static <T> List<T> nullSafe(List<T> list) {
        return list != null ? list : List.of();
    }
}
