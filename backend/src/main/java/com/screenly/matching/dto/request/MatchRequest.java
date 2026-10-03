package com.screenly.matching.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request to match a candidate resume with a job description")
public class MatchRequest {

    @NotNull(message = "Resume ID cannot be null")
    @Schema(description = "ID of candidate's parsed resume", example = "1")
    private Long resumeId;

    @NotNull(message = "Job Description ID cannot be null")
    @Schema(description = "ID of the target Job Description", example = "1")
    private Long jdId;
}
