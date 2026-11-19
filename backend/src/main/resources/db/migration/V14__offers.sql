-- N18d (G106): offer hai chiều. Recruiter gửi; ứng viên nhận (thẻ → HIRED) hoặc từ chối (thẻ → REJECTED).
-- Mỗi hồ sơ tối đa một offer SENT tại một thời điểm (service kiểm tra). Hết hạn không có job chạy nền:
-- API trả "expired" khi expires_at đã qua; nhận offer quá hạn bị từ chối; gửi offer mới thì offer quá hạn chuyển EXPIRED.
CREATE TABLE IF NOT EXISTS offers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL,
    status ENUM('SENT', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED') NOT NULL DEFAULT 'SENT',
    start_date DATE NULL,
    salary_text VARCHAR(100) NULL,
    note TEXT NULL,
    expires_at TIMESTAMP NULL,
    decline_reason VARCHAR(500) NULL,
    sent_by BIGINT NULL,
    responded_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_offers_app (application_id, created_at),
    CONSTRAINT fk_offers_app FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE
);
