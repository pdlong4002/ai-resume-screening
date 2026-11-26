package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ProjectDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.jd.entity.JobDescription;
import com.screenly.matching.config.MatchingProperties;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoreBreakdown;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.resume.entity.Resume;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScoringEngine {

    private final MatchingProperties properties;
    private final SkillService skillService;
    private final ObjectMapper objectMapper;

    private static final Map<String, Integer> EDUCATION_HIERARCHY = Map.of(
            "HIGH_SCHOOL", 0,
            "COLLEGE", 1,
            "BACHELOR", 2,
            "MASTER", 3,
            "PHD", 4
    );

    /**
     * Record representing the internal output of the skill component calculation.
     */
    public record SkillScoreResult(
            Double score,
            List<String> matched,
            List<PartialMatch> partial,
            List<String> missing
    ) {}

    /**
     * Calculates the deterministic 4-component score and generates transparent skill matching details.
     *
     * @param input Input criteria containing candidate details, JD requirements and semantic score
     * @return Complete deterministic scoring result with breakdown, explanations and applied weights
     */
    /**
     * N3: phiên bản công thức thực tế. JD có trọng số riêng thì thêm hậu tố phần trăm (vd "v4-w60.20.10.10"), để kết quả
     * chấm với trọng số khác nằm ở khóa cache / DB khác và tự tính lại khi recruiter đổi trọng số.
     */
    public String formulaVersion(MatchingProperties.Weights custom) {
        String base = StringUtils.hasText(properties.getFormulaVersion()) ? properties.getFormulaVersion() : "v3";
        if (custom == null) {
            return base;
        }
        return base + "-w" + percent(custom.getSkill()) + "." + percent(custom.getSemantic()) + "."
                + percent(custom.getExperience()) + "." + percent(custom.getEducation());
    }

    /** N3: trọng số riêng của JD (phần trăm → tỉ lệ), hoặc null nếu JD dùng mặc định. */
    public static MatchingProperties.Weights customWeights(JobDescription jd) {
        if (jd == null || jd.getWeightSkill() == null || jd.getWeightSemantic() == null
                || jd.getWeightExperience() == null || jd.getWeightEducation() == null) {
            return null;
        }
        MatchingProperties.Weights w = new MatchingProperties.Weights();
        w.setSkill(jd.getWeightSkill() / 100.0);
        w.setSemantic(jd.getWeightSemantic() / 100.0);
        w.setExperience(jd.getWeightExperience() / 100.0);
        w.setEducation(jd.getWeightEducation() / 100.0);
        return w;
    }

    private static long percent(double ratio) {
        return Math.round(ratio * 100);
    }

    public ScoringResult calculateScore(ScoringInput input) {
        if (input == null) {
            return ScoringResult.builder()
                    .score(0)
                    .breakdown(ScoreBreakdown.builder().build())
                    .matched(Collections.emptyList())
                    .partial(Collections.emptyList())
                    .missing(Collections.emptyList())
                    .weightsUsed(Collections.emptyMap())
                    .formulaVersion(properties.getFormulaVersion())
                    .build();
        }

        // 1. Skill Component
        SkillScoreResult skillResult = calculateSkillComponent(
                input.getCandidateSkills(),
                input.getJdRequiredSkills(),
                input.getJdPreferredSkills()
        );
        Double skillScore = (skillResult != null) ? skillResult.score() : null;

        // 2. Semantic Component (dùng giá trị tính sẵn nếu có, ví dụ khi mô phỏng What-If)
        Double semanticScore = input.getSemanticComponentOverride() != null
                ? input.getSemanticComponentOverride()
                : calculateSemanticComponent(input.getRawSemanticScore());

        // 3. Experience Component
        Double expScore = calculateExperienceComponent(
                input.getCandidateTotalYears(),
                input.getJdMinYears(),
                input.getCandidateTechnologies(),
                input.getCandidateTechnologySkillIds(),
                input.getJdRequiredSkills()
        );

        // 4. Education Component
        Double eduScore = calculateEducationComponent(
                input.getCandidateEducationLevel(),
                input.getJdEducationLevel()
        );

        // 5. Renormalization of weights
        // N3: trọng số riêng của JD (nếu có), ngược lại mặc định cấu hình
        MatchingProperties.Weights weights = input.getWeights() != null ? input.getWeights() : properties.getWeights();
        Map<String, Double> activeScores = new LinkedHashMap<>();
        Map<String, Double> baseWeights = new LinkedHashMap<>();

        if (skillScore != null) {
            activeScores.put("skill", skillScore);
            baseWeights.put("skill", weights.getSkill());
        }
        if (semanticScore != null) {
            activeScores.put("semantic", semanticScore);
            baseWeights.put("semantic", weights.getSemantic());
        }
        if (expScore != null) {
            activeScores.put("experience", expScore);
            baseWeights.put("experience", weights.getExperience());
        }
        if (eduScore != null) {
            activeScores.put("education", eduScore);
            baseWeights.put("education", weights.getEducation());
        }

        double totalActiveBaseWeight = baseWeights.values().stream().mapToDouble(Double::doubleValue).sum();
        Map<String, Double> normalizedWeights = new LinkedHashMap<>();
        double finalScoreVal = 0.0;

        if (totalActiveBaseWeight > 0.0) {
            for (Map.Entry<String, Double> entry : activeScores.entrySet()) {
                String key = entry.getKey();
                double rawScore = entry.getValue();
                double baseW = baseWeights.get(key);
                double normalizedW = baseW / totalActiveBaseWeight;
                normalizedWeights.put(key, Math.round(normalizedW * 10000.0) / 10000.0);
                finalScoreVal += normalizedW * rawScore;
            }
        }

        finalScoreVal = Math.max(0.0, Math.min(100.0, finalScoreVal));
        int finalScoreInt = (int) Math.round(finalScoreVal);

        ScoreBreakdown breakdown = ScoreBreakdown.builder()
                .skill(skillScore != null ? (int) Math.round(skillScore) : null)
                .semantic(semanticScore != null ? (int) Math.round(semanticScore) : null)
                .experience(expScore != null ? (int) Math.round(expScore) : null)
                .education(eduScore != null ? (int) Math.round(eduScore) : null)
                .build();

        List<String> matched = (skillResult != null) ? skillResult.matched() : Collections.emptyList();
        List<PartialMatch> partial = (skillResult != null) ? skillResult.partial() : Collections.emptyList();
        List<String> missing = (skillResult != null) ? skillResult.missing() : Collections.emptyList();

        return ScoringResult.builder()
                .score(finalScoreInt)
                .breakdown(breakdown)
                .matched(matched)
                .partial(partial)
                .missing(missing)
                .weightsUsed(normalizedWeights)
                .formulaVersion(formulaVersion(input.getWeights()))
                .build();
    }

    /**
     * Calculates the Skill component score (0 - 100).
     * Exact match = 1.0, Partial match = 0.5, Missing = 0.0.
     * Skill (v2) = sum(points_i * w_i) / sum(w_i) * 100, w = requiredSkillWeight (3) for each required skill,
     * preferredSkillWeight (1) for each preferred skill.
     */
    public SkillScoreResult calculateSkillComponent(
            List<Skill> candidateSkills,
            List<Skill> requiredSkills,
            List<Skill> preferredSkills
    ) {
        boolean hasRequired = (requiredSkills != null && !requiredSkills.isEmpty());
        boolean hasPreferred = (preferredSkills != null && !preferredSkills.isEmpty());

        if (!hasRequired && !hasPreferred) {
            return null;
        }

        Set<Long> candidateSkillIds = (candidateSkills != null)
                ? candidateSkills.stream().map(Skill::getId).filter(Objects::nonNull).collect(Collectors.toSet())
                : Collections.emptySet();
        Set<String> candidateSkillNames = (candidateSkills != null)
                ? candidateSkills.stream().map(s -> s.getCanonicalName().toLowerCase().trim()).collect(Collectors.toSet())
                : Collections.emptySet();

        List<String> matched = new ArrayList<>();
        List<PartialMatch> partial = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        Double requiredRatio = null;
        if (hasRequired) {
            double requiredPoints = 0.0;
            for (Skill req : requiredSkills) {
                if (isSkillExactMatched(req, candidateSkillIds, candidateSkillNames)) {
                    requiredPoints += properties.getSkill().getExactMatchScore();
                    if (!matched.contains(req.getCanonicalName())) {
                        matched.add(req.getCanonicalName());
                    }
                } else {
                    Skill relatedSkill = findRelatedCandidateSkill(req, candidateSkills);
                    if (relatedSkill != null) {
                        requiredPoints += properties.getSkill().getPartialMatchScore();
                        partial.add(new PartialMatch(req.getCanonicalName(), relatedSkill.getCanonicalName()));
                    } else {
                        requiredPoints += properties.getSkill().getMissingScore();
                        if (!missing.contains(req.getCanonicalName())) {
                            missing.add(req.getCanonicalName());
                        }
                    }
                }
            }
            requiredRatio = requiredPoints / requiredSkills.size();
        }

        Double preferredRatio = null;
        if (hasPreferred) {
            double preferredPoints = 0.0;
            for (Skill pref : preferredSkills) {
                if (isSkillExactMatched(pref, candidateSkillIds, candidateSkillNames)) {
                    preferredPoints += properties.getSkill().getExactMatchScore();
                    if (!matched.contains(pref.getCanonicalName())) {
                        matched.add(pref.getCanonicalName());
                    }
                } else {
                    Skill relatedSkill = findRelatedCandidateSkill(pref, candidateSkills);
                    if (relatedSkill != null) {
                        preferredPoints += properties.getSkill().getPartialMatchScore();
                        partial.add(new PartialMatch(pref.getCanonicalName(), relatedSkill.getCanonicalName()));
                    } else {
                        preferredPoints += properties.getSkill().getMissingScore();
                    }
                }
            }
            preferredRatio = preferredPoints / preferredSkills.size();
        }

        // Công thức v2 (F17): trung bình có trọng số theo TỪNG skill. Mỗi skill bắt buộc nặng
        // requiredSkillWeight, mỗi skill ưu tiên nặng preferredSkillWeight, nên một skill bắt buộc
        // luôn đáng giá hơn một skill ưu tiên, dù JD có bao nhiêu skill mỗi loại.
        // (v1 chia 70/30 theo NHÓM: JD chỉ có 1 skill ưu tiên thì skill đó gánh cả 30%.)
        double requiredWeight = properties.getSkill().getRequiredSkillWeight();
        double preferredWeight = properties.getSkill().getPreferredSkillWeight();
        int requiredCount = hasRequired ? requiredSkills.size() : 0;
        int preferredCount = hasPreferred ? preferredSkills.size() : 0;
        double totalWeight = requiredCount * requiredWeight + preferredCount * preferredWeight;
        double weightedPoints = (requiredRatio != null ? requiredRatio * requiredCount * requiredWeight : 0.0)
                + (preferredRatio != null ? preferredRatio * preferredCount * preferredWeight : 0.0);
        double skillScore = totalWeight > 0.0 ? weightedPoints / totalWeight * 100.0 : 0.0;

        return new SkillScoreResult(skillScore, matched, partial, missing);
    }

    /**
     * Calculates the Semantic component score (0 - 100) using calibrated range [lo, hi].
     */
    public Double calculateSemanticComponent(Double rawSemanticScore) {
        if (rawSemanticScore == null) {
            return null;
        }

        double lo = properties.getSemanticCalibration().getLo();
        double hi = properties.getSemanticCalibration().getHi();

        if (hi <= lo) {
            return Math.min(100.0, Math.max(0.0, rawSemanticScore * 100.0));
        }

        if (rawSemanticScore <= lo) {
            return 0.0;
        }
        if (rawSemanticScore >= hi) {
            return 100.0;
        }
        return ((rawSemanticScore - lo) / (hi - lo)) * 100.0;
    }

    /**
     * Calculates the Experience component score (0 - 100).
     * Experience = 0.5 * yearsRatio + 0.5 * projectRelevance.
     * If minYears == 0/null, drops yearsRatio and relies on projectRelevance.
     */
    public Double calculateExperienceComponent(
            Double candidateTotalYears,
            Integer jdMinYears,
            List<String> candidateTechnologies,
            List<Skill> jdRequiredSkills
    ) {
        return calculateExperienceComponent(candidateTotalYears, jdMinYears, candidateTechnologies, null, jdRequiredSkills);
    }

    /**
     * Thành phần Kinh nghiệm = years ratio + project relevance.
     * F2 (formula v3): một skill bắt buộc của JD tính là "có trong dự án/công việc" khi id của nó nằm trong
     * {@code candidateTechnologySkillIds} (technologies đã tra qua từ điển skill), hoặc tên trùng KHỚP CHÍNH XÁC.
     * Trước đây so chuỗi con hai chiều nên "java" khớp nhầm "javascript" và "c" khớp gần như mọi thứ.
     */
    public Double calculateExperienceComponent(
            Double candidateTotalYears,
            Integer jdMinYears,
            List<String> candidateTechnologies,
            Set<Long> candidateTechnologySkillIds,
            List<Skill> jdRequiredSkills
    ) {
        boolean hasMinYears = (jdMinYears != null && jdMinYears > 0);
        boolean hasRequiredSkills = (jdRequiredSkills != null && !jdRequiredSkills.isEmpty());

        Double yearsRatio = null;
        if (hasMinYears) {
            double candidateYears = (candidateTotalYears != null && candidateTotalYears > 0) ? candidateTotalYears : 0.0;
            yearsRatio = Math.min(1.0, candidateYears / (double) jdMinYears);
        }

        Double projectRelevance = null;
        if (hasRequiredSkills) {
            Set<String> candidateTechLower = (candidateTechnologies != null)
                    ? candidateTechnologies.stream()
                    .filter(StringUtils::hasText)
                    .map(s -> s.toLowerCase().trim())
                    .collect(Collectors.toSet())
                    : Collections.emptySet();

            Set<Long> techIds = candidateTechnologySkillIds != null ? candidateTechnologySkillIds : Collections.emptySet();
            int matchedCount = 0;
            for (Skill req : jdRequiredSkills) {
                boolean byId = req.getId() != null && techIds.contains(req.getId());
                boolean byName = req.getCanonicalName() != null
                        && candidateTechLower.contains(req.getCanonicalName().toLowerCase().trim());
                if (byId || byName) {
                    matchedCount++;
                }
            }
            projectRelevance = (double) matchedCount / jdRequiredSkills.size();
        }

        if (yearsRatio != null && projectRelevance != null) {
            double wYears = properties.getExperience().getYearsRatioWeight();
            double wRel = properties.getExperience().getProjectRelevanceWeight();
            return (wYears * yearsRatio + wRel * projectRelevance) * 100.0;
        } else if (yearsRatio != null) {
            return yearsRatio * 100.0;
        } else if (projectRelevance != null) {
            return projectRelevance * 100.0;
        } else {
            return null;
        }
    }

    /**
     * Calculates the Education component score (0 - 100).
     * Meets/exceeds = 100, 1 level lower = 50, 2+ levels lower = 0.
     * If JD does not require education, returns null (renormalized).
     */
    public Double calculateEducationComponent(String candidateEdu, String jdEdu) {
        if (!StringUtils.hasText(jdEdu)) {
            return null;
        }

        Integer jdRank = EDUCATION_HIERARCHY.get(jdEdu.toUpperCase().trim());
        if (jdRank == null) {
            return null;
        }

        Integer candidateRank = StringUtils.hasText(candidateEdu)
                ? EDUCATION_HIERARCHY.get(candidateEdu.toUpperCase().trim())
                : null;

        if (candidateRank == null) {
            return properties.getEducation().getTwoOrMoreLowerScore();
        }

        int diff = candidateRank - jdRank;
        if (diff >= 0) {
            return properties.getEducation().getExactOrHigherScore();
        } else if (diff == -1) {
            return properties.getEducation().getOneLevelLowerScore();
        } else {
            return properties.getEducation().getTwoOrMoreLowerScore();
        }
    }

    /**
     * Helper to build a ScoringInput from Resume entity, JobDescription entity and skills.
     */
    public ScoringInput buildInput(
            Resume resume,
            JobDescription jd,
            Double rawSemanticScore,
            List<Skill> candidateSkills,
            List<Skill> jdRequiredSkills,
            List<Skill> jdPreferredSkills
    ) {
        ResumeStructuredData data = null;
        if (resume != null && StringUtils.hasText(resume.getParsedJson())) {
            try {
                String jsonStr = resume.getParsedJson().trim();
                if (jsonStr.startsWith("\"") && jsonStr.endsWith("\"")) {
                    jsonStr = objectMapper.readValue(jsonStr, String.class);
                }
                data = objectMapper.readValue(jsonStr, ResumeStructuredData.class);
            } catch (Exception e) {
                log.warn("Failed to parse resume JSON data for resume id: {}", resume.getId(), e);
            }
        }

        Double totalYears = null;
        String highestEdu = null;
        List<String> technologies = new ArrayList<>();

        if (data != null) {
            totalYears = data.totalYearsExperience();
            highestEdu = data.highestEducationLevel();

            if (data.experience() != null) {
                for (ExperienceDto exp : data.experience()) {
                    if (exp.technologies() != null) {
                        technologies.addAll(exp.technologies());
                    }
                }
            }
            if (data.projects() != null) {
                for (ProjectDto proj : data.projects()) {
                    if (proj.technologies() != null) {
                        technologies.addAll(proj.technologies());
                    }
                }
            }
            if (data.skills() != null) {
                if (data.skills().languages() != null) technologies.addAll(data.skills().languages());
                if (data.skills().frameworks() != null) technologies.addAll(data.skills().frameworks());
                if (data.skills().databases() != null) technologies.addAll(data.skills().databases());
                if (data.skills().cloud() != null) technologies.addAll(data.skills().cloud());
                if (data.skills().tools() != null) technologies.addAll(data.skills().tools());
                if (data.skills().other() != null) technologies.addAll(data.skills().other());
            }
        }

        return ScoringInput.builder()
                .candidateSkills(candidateSkills)
                .candidateTotalYears(totalYears)
                .candidateEducationLevel(highestEdu)
                .candidateTechnologies(technologies)
                // F2: tra id skill một lần (chỉ đọc từ điển), dùng cho project relevance
                .candidateTechnologySkillIds(technologies.isEmpty() ? Set.of() : skillService.resolveSkillIds(technologies))
                .resumeStructuredData(data)
                .jdRequiredSkills(jdRequiredSkills)
                .jdPreferredSkills(jdPreferredSkills)
                .jdMinYears(jd != null ? jd.getMinYears() : null)
                .jdEducationLevel(jd != null ? jd.getEducationLevel() : null)
                .weights(customWeights(jd))
                .rawSemanticScore(rawSemanticScore)
                .build();
    }

    /**
     * Tạo input mới như thể CV có thêm các skill {@code extraSkills} (What-If, N1).
     * Skill được thêm vào cả danh sách skill (thành phần Skill) lẫn technologies (thành phần project relevance),
     * giống như ứng viên ghi skill đó vào mục Kỹ năng của CV. Các thành phần khác giữ nguyên.
     */
    public ScoringInput withAdditionalSkills(ScoringInput base, Collection<Skill> extraSkills) {
        if (extraSkills == null || extraSkills.isEmpty()) {
            return base;
        }
        List<Skill> skills = new ArrayList<>(base.getCandidateSkills() != null ? base.getCandidateSkills() : List.of());
        List<String> technologies = new ArrayList<>(
                base.getCandidateTechnologies() != null ? base.getCandidateTechnologies() : List.of());
        Set<Long> technologyIds = new HashSet<>(
                base.getCandidateTechnologySkillIds() != null ? base.getCandidateTechnologySkillIds() : Set.of());
        for (Skill extra : extraSkills) {
            skills.add(extra);
            technologies.add(extra.getCanonicalName());
            if (extra.getId() != null) {
                technologyIds.add(extra.getId());
            }
        }
        return ScoringInput.builder()
                .candidateSkills(skills)
                .candidateTotalYears(base.getCandidateTotalYears())
                .candidateEducationLevel(base.getCandidateEducationLevel())
                .candidateTechnologies(technologies)
                .candidateTechnologySkillIds(technologyIds)
                .resumeStructuredData(base.getResumeStructuredData())
                .jdRequiredSkills(base.getJdRequiredSkills())
                .jdPreferredSkills(base.getJdPreferredSkills())
                .jdMinYears(base.getJdMinYears())
                .jdEducationLevel(base.getJdEducationLevel())
                .weights(base.getWeights())
                .rawSemanticScore(base.getRawSemanticScore())
                .semanticComponentOverride(base.getSemanticComponentOverride())
                .build();
    }

    private boolean isSkillExactMatched(Skill target, Set<Long> candidateIds, Set<String> candidateNames) {
        if (target == null) return false;
        if (target.getId() != null && candidateIds.contains(target.getId())) {
            return true;
        }
        return target.getCanonicalName() != null && candidateNames.contains(target.getCanonicalName().toLowerCase().trim());
    }

    private Skill findRelatedCandidateSkill(Skill targetSkill, List<Skill> candidateSkills) {
        if (targetSkill == null || targetSkill.getId() == null || candidateSkills == null || candidateSkills.isEmpty()) {
            return null;
        }
        Set<Long> relatedIds = skillService.getRelatedSkillIds(targetSkill.getId());
        if (relatedIds.isEmpty()) {
            return null;
        }
        for (Skill cSkill : candidateSkills) {
            if (cSkill.getId() != null && relatedIds.contains(cSkill.getId())) {
                return cSkill;
            }
        }
        return null;
    }
}
