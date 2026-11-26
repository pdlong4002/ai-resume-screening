package com.screenly.jd.event;

import java.time.Instant;

/** N20: recruiter đặt / sửa lịch phỏng vấn; module thông báo báo cho ứng viên (nếu thẻ gắn tài khoản). */
public record InterviewScheduledEvent(Long applicationId, Long candidateId, Long jdId, String jdTitle, Instant at, String mode) {
}
