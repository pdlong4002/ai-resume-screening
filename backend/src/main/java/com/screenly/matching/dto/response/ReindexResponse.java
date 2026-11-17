package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** F1c: số tài liệu sẽ được index lại (công việc chạy nền). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Number of documents scheduled for re-indexing in the background")
public class ReindexResponse {
    @Schema(description = "READY resumes to index", example = "10")
    private long resumes;
    @Schema(description = "Job descriptions to index", example = "13")
    private long jds;
}
