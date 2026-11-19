package com.screenly.jd.event;

/**
 * F25: recruiter đưa CV của một tài khoản ứng viên vào pipeline (từ Kho ứng viên / phiên lọc).
 * Module thông báo báo cho ứng viên rằng họ được mời vào quy trình tuyển dụng của tin.
 */
public record ApplicationInvitedEvent(Long applicationId, Long candidateId, Long jdId, String jdTitle) {
}
