package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * Kết quả mô phỏng What-If (N1). Chỉ do ScoringEngine tính, không gọi LLM, không đổi điểm chính thức.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "What-If simulation result computed by the deterministic engine (no LLM, official score unchanged)")
public class SimulationResponse {

    @Schema(description = "Match result ID", example = "12")
    private Long matchId;

    @Schema(description = "Official stored score of the match", example = "50")
    private Integer officialScore;

    @Schema(description = "Score recomputed now without extra skills (baseline for the deltas)", example = "50")
    private Integer currentScore;

    @Schema(description = "Score if the candidate also had the selected skills", example = "68")
    private Integer simulatedScore;

    @Schema(description = "simulatedScore - currentScore", example = "18")
    private Integer delta;

    @Schema(description = "Selected skills used for simulatedScore (canonical names)")
    private List<String> selectedSkills;

    @Schema(description = "4-component breakdown of the simulated score")
    private ScoreBreakdown simulatedBreakdown;

    @Schema(description = "Weights used for the simulated score")
    private Map<String, Double> weightsUsed;

    @Schema(description = "Every JD skill the candidate does not fully match, sorted by score gain (highest first)")
    private List<SkillImpact> skillImpacts;

    @Schema(description = "Skills the candidate has claimed on this match")
    private List<String> claimedSkills;
}
