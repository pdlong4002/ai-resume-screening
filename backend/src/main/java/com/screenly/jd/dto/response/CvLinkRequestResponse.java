package com.screenly.jd.dto.response;

import java.time.Instant;

/** N19: yêu cầu xác nhận đang chờ ứng viên trả lời (không kèm nội dung CV). */
public record CvLinkRequestResponse(Long id, Long jdId, String jdTitle, String company, String resumeFilename, Instant createdAt) {
}
