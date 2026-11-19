package com.screenly.jd.dto.request;

import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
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

    /** N18: chỉ dùng khi status = REJECTED; bỏ trống thì lấy NOT_FIT. */
    private RejectionReason rejectionReason;
}
