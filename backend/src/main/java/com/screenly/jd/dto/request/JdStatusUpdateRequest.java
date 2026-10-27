package com.screenly.jd.dto.request;

import com.screenly.jd.enums.JdStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JdStatusUpdateRequest {

    @NotNull(message = "status must not be null")
    private JdStatus status;
}
