package com.screenly.ai.dto;

import java.util.List;

public record ResumeStructuredData(
        String fullName,
        String email,
        List<EducationDto> education,
        List<ExperienceDto> experience,
        List<ProjectDto> projects,
        SkillsDto skills,
        List<String> certifications,
        Double totalYearsExperience,
        String highestEducationLevel,
        /** Bằng chứng cho từng skill: đoạn trích nguyên văn + nguồn (N9). Có thể null với dữ liệu cũ. */
        List<SkillEvidenceDto> skillEvidence
) {

    /** Constructor không có bằng chứng (dữ liệu cũ / test). */
    public ResumeStructuredData(String fullName, String email, List<EducationDto> education,
                                List<ExperienceDto> experience, List<ProjectDto> projects, SkillsDto skills,
                                List<String> certifications, Double totalYearsExperience,
                                String highestEducationLevel) {
        this(fullName, email, education, experience, projects, skills, certifications,
                totalYearsExperience, highestEducationLevel, null);
    }

    /** Bản sao với danh sách bằng chứng mới (sau khi kiểm tra đoạn trích có thật trong CV). */
    public ResumeStructuredData withSkillEvidence(List<SkillEvidenceDto> evidence) {
        return new ResumeStructuredData(fullName, email, education, experience, projects, skills,
                certifications, totalYearsExperience, highestEducationLevel, evidence);
    }
}
