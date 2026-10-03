package com.screenly.ai.dto;

import java.util.List;

public record MatchExplanationDto(
        String summary,
        List<String> suggestions
) {}
