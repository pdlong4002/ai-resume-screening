package com.screenly.matching.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "screenly.matching")
public class MatchingProperties {

    private String formulaVersion = "v4";
    /** N10a: số JD tối đa được tự match lại khi upload bản CV mới (mỗi JD 1 lời gọi LLM cho phần giải thích). */
    private int rematchLimit = 10;
    private Weights weights = new Weights();
    private SemanticCalibration semanticCalibration = new SemanticCalibration();
    private SemanticAggregation semanticAggregation = new SemanticAggregation();
    private SkillConfig skill = new SkillConfig();
    private ExperienceConfig experience = new ExperienceConfig();
    private EducationConfig education = new EducationConfig();

    @Data
    public static class Weights {
        private double skill = 0.45;
        private double semantic = 0.25;
        private double experience = 0.20;
        private double education = 0.10;
    }

    @Data
    public static class SemanticCalibration {
        private double lo = 0.50;
        private double hi = 0.90;
    }

    /** A5b (G14): điểm semantic = trung bình {@code topChunks} chunk CV giống JD nhất. */
    @Data
    public static class SemanticAggregation {
        private int topChunks = 3;
    }

    @Data
    public static class SkillConfig {
        /** Trọng số của MỖI skill bắt buộc trong thành phần Skill (công thức v2, F17). */
        private double requiredSkillWeight = 3.0;
        /** Trọng số của MỖI skill ưu tiên trong thành phần Skill. */
        private double preferredSkillWeight = 1.0;
        private double exactMatchScore = 1.0;
        private double partialMatchScore = 0.5;
        private double missingScore = 0.0;
    }

    @Data
    public static class ExperienceConfig {
        private double yearsRatioWeight = 0.5;
        private double projectRelevanceWeight = 0.5;
    }

    @Data
    public static class EducationConfig {
        private double exactOrHigherScore = 100.0;
        private double oneLevelLowerScore = 50.0;
        private double twoOrMoreLowerScore = 0.0;
    }
}
