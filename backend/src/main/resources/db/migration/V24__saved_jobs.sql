-- N39: ứng viên lưu tin tuyển dụng để xem lại. Xóa tin hoặc tài khoản thì xóa luôn dòng lưu.
CREATE TABLE IF NOT EXISTS saved_jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    jd_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_saved_jobs_user_jd UNIQUE (user_id, jd_id),
    CONSTRAINT fk_saved_jobs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_jobs_jd FOREIGN KEY (jd_id) REFERENCES job_descriptions(id) ON DELETE CASCADE
);
