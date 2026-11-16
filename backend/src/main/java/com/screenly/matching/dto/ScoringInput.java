package com.screenly.matching.dto;

import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.skill.entity.Skill;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScoringInput {

    // Candidate details
    private List<Skill> candidateSkills;
    private Double candidateTotalYears;
    private String candidateEducationLevel;
    private List<String> candidateTechnologies;
    private ResumeStructuredData resumeStructuredData;

    // Job Description details
    private List<Skill> jdRequiredSkills;
    private List<Skill> jdPreferredSkills;
    private Integer jdMinYears;
    private String jdEducationLevel;

    // Semantic Similarity
    private Double rawSemanticScore;

    /**
     * Điểm semantic (0-100) đã tính sẵn. Nếu khác null thì dùng thay cho rawSemanticScore.
     * Dùng khi mô phỏng (What-If) để không phải gọi lại embedding.
     */
    private Double semanticComponentOverride;
}
