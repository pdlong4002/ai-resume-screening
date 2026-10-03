package com.screenly.ai.dto;

import java.util.List;

public record JdStructuredData(
        String title,
        List<String> requiredSkills,
        List<String> preferredSkills,
        Integer minYears,
        String educationLevel,
        List<String> responsibilities,
        String location,
        String workMode
) {}
