package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Tóm tắt Fit Report của một hồ sơ ứng tuyển (N8): cùng con số mà ứng viên đã thấy trước khi apply.
 * Chi tiết đầy đủ lấy qua GET /api/matches/{matchId}.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Fit Report summary attached to a job application (same numbers the candidate saw)")
public class FitSummary {

    @Schema(description = "Match result ID (GET /api/matches/{id} for the full report)", example = "42")
    private Long matchId;

    @Schema(description = "Official score", example = "72")
    private Integer score;

    @Schema(description = "Score if the candidate's self-declared skills are counted; null if none", example = "78")
    private Integer scoreWithClaims;

    @Schema(description = "Number of fully matched JD skills", example = "5")
    private int matchedCount;

    @Schema(description = "Missing required skills", example = "[\"Kubernetes\"]")
    private List<String> missingSkills;

    @Schema(description = "Skills the candidate self-declared", example = "[\"Docker\"]")
    private List<String> claimedSkills;
}
