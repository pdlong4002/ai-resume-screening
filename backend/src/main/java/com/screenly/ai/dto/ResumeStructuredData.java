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
        String highestEducationLevel
) {}
