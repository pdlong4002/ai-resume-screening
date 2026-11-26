package com.screenly.jd.dto.response;

import com.screenly.jd.enums.InterviewMode;

import java.time.Instant;

/** N20: lịch phỏng vấn hiện hành của thẻ (cả recruiter và ứng viên đều thấy). */
public record InterviewInfo(Instant at, InterviewMode mode, String location, String message) {
}
