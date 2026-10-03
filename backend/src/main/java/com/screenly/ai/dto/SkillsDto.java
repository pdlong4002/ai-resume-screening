package com.screenly.ai.dto;

import java.util.List;

public record SkillsDto(
        List<String> languages,
        List<String> frameworks,
        List<String> databases,
        List<String> cloud,
        List<String> tools,
        List<String> other
) {}
