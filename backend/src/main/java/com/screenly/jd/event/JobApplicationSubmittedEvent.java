package com.screenly.jd.event;

/**
 * Phát ra sau khi ứng viên nộp hồ sơ vào một JD (N8, G22).
 * Module matching lắng nghe để chắc chắn đã có kết quả match (Fit Report) cho cặp (CV, JD).
 * Dùng event thay vì gọi thẳng MatchingService để tránh vòng phụ thuộc jd <-> matching.
 */
public record JobApplicationSubmittedEvent(Long applicationId, Long resumeId, Long jdId) {
}
