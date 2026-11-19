package com.screenly.jd.dto.request;

import com.screenly.jd.enums.JobApplicationStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** N5a (G83): recruiter chuyển hồ sơ ứng tuyển sang bước khác của pipeline. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobApplicationStatusUpdateRequest {

    @NotNull(message = "status must not be null")
    private JobApplicationStatus status;
}
