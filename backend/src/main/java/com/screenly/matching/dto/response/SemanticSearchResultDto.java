package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Semantic vector search result from VectorStore")
public class SemanticSearchResultDto {

    @Schema(description = "Document ID in VectorStore", example = "resume:10")
    private String documentId;

    @Schema(description = "Resume ID", example = "10")
    private Long resumeId;

    @Schema(description = "Cosine semantic similarity score (0.0 - 1.0)", example = "0.854")
    private Double similarityScore;

    @Schema(description = "Resume content snippet")
    private String snippet;

    @Schema(description = "Document metadata")
    private Map<String, Object> metadata;
}
