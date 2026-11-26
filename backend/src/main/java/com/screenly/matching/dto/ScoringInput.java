package com.screenly.matching.dto;

import com.screenly.matching.config.MatchingProperties;

import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.skill.entity.Skill;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Set;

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
    /** F2: id skill của {@code candidateTechnologies} (tra từ điển, không tạo mới). Null = chỉ so tên chính xác. */
    private Set<Long> candidateTechnologySkillIds;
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

    /** N3: trọng số riêng của JD (tỉ lệ 0..1); null = mặc định cấu hình. Đổi trọng số thì đổi formula version. */
    private MatchingProperties.Weights weights;
}
