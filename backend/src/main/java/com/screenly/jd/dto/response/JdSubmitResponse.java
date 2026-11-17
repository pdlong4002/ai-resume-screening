package com.screenly.jd.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** P3a: JD đang được phân tích ở nền. Poll /api/tasks/{taskId}; khi DONE, refId của task là id JD. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Job description accepted for background analysis")
public class JdSubmitResponse {
    @Schema(description = "Poll /api/tasks/{taskId}; when DONE its refId is the new JD id", example = "42")
    private Long taskId;
}
