package com.screenly.ai.dto;

import java.util.List;

public record ExperienceDto(
        String company,
        String title,
        String startDate,
        String endDate,
        String description,
        List<String> technologies
) {}
