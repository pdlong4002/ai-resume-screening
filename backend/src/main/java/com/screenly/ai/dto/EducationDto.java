package com.screenly.ai.dto;

import java.util.List;

public record EducationDto(
        String school,
        String degree,
        String major,
        Integer startYear,
        Integer endYear
) {}
