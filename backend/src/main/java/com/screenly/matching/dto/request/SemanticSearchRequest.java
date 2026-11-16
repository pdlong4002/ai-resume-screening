package com.screenly.matching.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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
    @Size(max = 2000, message = "Search query must not exceed 2000 characters")
    @Schema(description = "Job description text or search criteria to match against", example = "Senior Java Engineer with Spring Boot, Redis, Microservices")
    private String query;

    @Schema(description = "Maximum number of resumes to return", example = "5")
    @Builder.Default
    @Min(value = 1, message = "topK must be at least 1")
    @Max(value = 50, message = "topK must not exceed 50")
    private Integer topK = 5;

    @Schema(description = "Minimum similarity threshold (0.0 - 1.0)", example = "0.0")
    @Builder.Default
    @DecimalMin(value = "0.0", message = "threshold must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "threshold must be between 0 and 1")
    private Double threshold = 0.0;
}
