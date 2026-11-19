package com.screenly.jd.event;

import com.screenly.jd.enums.JobApplicationStatus;

/**
 * N5a (G83): phát ra khi recruiter đổi trạng thái một hồ sơ ứng tuyển (trong transaction của thay đổi).
 * Module thông báo lắng nghe để báo cho ứng viên (N5b), nên jd không phụ thuộc vào module đó.
 */
public record JobApplicationStatusChangedEvent(
        Long applicationId,
        Long candidateId,
        Long jdId,
        String jdTitle,
        JobApplicationStatus from,
        JobApplicationStatus to) {
}
