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
@Schema(description = "Semantic similarity score result between a CV and JD content")
public class SemanticSimilarityResponse {

    @Schema(description = "Resume ID", example = "1")
    private Long resumeId;

    @Schema(description = "Job Description ID", example = "2")
    private Long jdId;

    @Schema(description = "Job Description title", example = "Senior Java Backend Engineer")
    private String jdTitle;

    @Schema(description = "Original resume filename", example = "alice_cv.pdf")
    private String resumeFilename;

    @Schema(description = "Raw cosine similarity score (0.0 - 1.0)", example = "0.824")
    private Double rawSimilarityScore;

    @Schema(description = "Calibrated similarity score on scale 0 - 100", example = "82")
    private Integer calibratedScore;
}
