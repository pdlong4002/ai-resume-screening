package com.screenly.jd.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JdApplyRequest {

    @NotNull(message = "resumeId must not be null")
    private Long resumeId;

    private String note;
}
