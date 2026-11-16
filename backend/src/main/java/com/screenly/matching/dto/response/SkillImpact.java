package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Mức tăng điểm nếu ứng viên có thêm đúng một skill của JD (N1).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Score gain if the candidate had this single JD skill")
public class SkillImpact {

    @Schema(description = "Canonical skill name from the JD", example = "Docker")
    private String skill;

    @Schema(description = "REQUIRED or PREFERRED in the JD", example = "REQUIRED")
    private String requirement;

    @Schema(description = "Current status in the match: MISSING or PARTIAL", example = "MISSING")
    private String currentStatus;

    @Schema(description = "Points gained on the overall score (0-100 scale)", example = "6")
    private Integer gain;

    @Schema(description = "True if the candidate already claimed this skill", example = "false")
    private boolean claimed;
}
