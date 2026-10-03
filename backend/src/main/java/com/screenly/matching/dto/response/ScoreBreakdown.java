package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Breakdown of deterministic match scores across all 4 components")
public class ScoreBreakdown {

    @Schema(description = "Skill match score (0-100)", example = "90")
    private Integer skill;

    @Schema(description = "Semantic vector similarity score (0-100)", example = "84")
    private Integer semantic;

    @Schema(description = "Experience and project relevance score (0-100)", example = "82")
    private Integer experience;

    @Schema(description = "Education level compliance score (0-100)", example = "100")
    private Integer education;
}
