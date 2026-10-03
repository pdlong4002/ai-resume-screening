package com.screenly.ai.dto;

import java.util.List;

public record ProjectDto(
        String name,
        String description,
        List<String> technologies
) {}
