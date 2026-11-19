package com.screenly.jd.dto.response;

import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** N18b: một mục trong lịch sử bước. Ứng viên xem thì không có người chuyển và lý do loại. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StageEventResponse {
    /** null = thẻ vừa được tạo. */
    private JobApplicationStatus fromStatus;
    private JobApplicationStatus toStatus;
    private RejectionReason rejectionReason;
    private String actorName;
    private Instant createdAt;
}
