package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Complete deterministic scoring calculation result")
public class ScoringResult {

    @Schema(description = "Overall final match score (0-100)", example = "87")
    private Integer score;

    @Schema(description = "4-component score breakdown")
    private ScoreBreakdown breakdown;

    @Schema(description = "List of skills that fully matched", example = "[\"Java\", \"Spring Boot\"]")
    private List<String> matched;

    @Schema(description = "List of partially matched skills with candidate equivalents")
    private List<PartialMatch> partial;

    @Schema(description = "List of required skills missing from candidate profile", example = "[\"Kubernetes\"]")
    private List<String> missing;

    @Schema(description = "Normalized weights applied after renormalization")
    private Map<String, Double> weightsUsed;

    @Schema(description = "Version of the scoring formula used", example = "v1")
    private String formulaVersion;
}
