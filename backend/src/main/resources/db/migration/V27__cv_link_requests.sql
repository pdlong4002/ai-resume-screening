-- N19: CV nhà tuyển dụng tải lên có email trùng tài khoản ứng viên: hỏi ứng viên trước khi gắn thẻ vào tài khoản.
CREATE TABLE IF NOT EXISTS cv_link_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL,
    candidate_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP NULL,
    CONSTRAINT uk_cv_link_requests_app_candidate UNIQUE (application_id, candidate_id),
    INDEX idx_cv_link_requests_candidate (candidate_id, status),
    CONSTRAINT fk_cv_link_requests_app FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE,
    CONSTRAINT fk_cv_link_requests_candidate FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE CASCADE
);
