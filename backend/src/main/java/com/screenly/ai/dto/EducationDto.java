package com.screenly.ai.dto;

public record EducationDto(
        String school,
        String degree,
        String major,
        Integer startYear,
        Integer endYear
) {}
