-- N40: email nhà tuyển dụng gửi cho ứng viên của một thẻ (chỉ lưu người nhận + tiêu đề, không lưu nội dung).
CREATE TABLE IF NOT EXISTS candidate_emails (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL,
    sent_by BIGINT NOT NULL,
    to_address VARCHAR(255) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_candidate_emails_app (application_id, created_at),
    CONSTRAINT fk_candidate_emails_app FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE
);
