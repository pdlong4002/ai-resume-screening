package com.screenly.matching.service;

import com.screenly.matching.dto.ExplanationContext;
import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.matching.dto.response.ScoringResult;

public interface MatchExplanationService {

    /**
     * Generates a transparent, anti-hallucination match explanation (summary + suggestions)
     * using LLM with guardrail protection and deterministic fallback.
     *
     * @param jobTitle Job title of the position
     * @param scoringResult Deterministic result computed by ScoringEngine
     * @return Validated and guardrailed MatchExplanationDto
     */
    default MatchExplanationDto generateExplanation(String jobTitle, ScoringResult scoringResult) {
        return generateExplanation(jobTitle, scoringResult, ExplanationContext.empty());
    }

    /**
     * Như trên, kèm bằng chứng skill và thứ tự ưu tiên của các skill còn thiếu (A7, G24).
     */
    MatchExplanationDto generateExplanation(String jobTitle, ScoringResult scoringResult, ExplanationContext context);
}
