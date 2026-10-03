package com.screenly.matching.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Semantic search request for matching resumes against JD criteria")
public class SemanticSearchRequest {

    @NotBlank(message = "Search query must not be blank")
    @Schema(description = "Job description text or search criteria to match against", example = "Senior Java Engineer with Spring Boot, Redis, Microservices")
    private String query;

    @Schema(description = "Maximum number of resumes to return", example = "5")
    @Builder.Default
    private Integer topK = 5;

    @Schema(description = "Minimum similarity threshold (0.0 - 1.0)", example = "0.0")
    @Builder.Default
    private Double threshold = 0.0;
}
