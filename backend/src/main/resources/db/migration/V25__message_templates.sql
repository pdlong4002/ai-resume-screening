-- N38: mẫu tin nhắn của recruiter (mời phỏng vấn, gửi offer, từ chối) có chỗ điền {ten}, {vi_tri}, {cong_ty}.
CREATE TABLE IF NOT EXISTS message_templates (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    kind VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL,
    INDEX idx_message_templates_owner (owner_id),
    CONSTRAINT fk_message_templates_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- N38: lời nhắn ứng viên thấy khi bị loại (chọn từ mẫu hoặc tự viết); NULL = không có.
ALTER TABLE job_applications ADD COLUMN rejection_message VARCHAR(1000) NULL;
