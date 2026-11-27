-- N25 (G128): phiếu đánh giá phỏng vấn của một thẻ (một phiếu, sửa được). Chỉ bên tuyển dụng thấy.
ALTER TABLE job_applications
    ADD COLUMN feedback_technical INT NULL,
    ADD COLUMN feedback_problem_solving INT NULL,
    ADD COLUMN feedback_communication INT NULL,
    ADD COLUMN feedback_attitude INT NULL,
    ADD COLUMN feedback_recommendation VARCHAR(20) NULL,
    ADD COLUMN feedback_comment TEXT NULL,
    ADD COLUMN feedback_at TIMESTAMP NULL,
    ADD COLUMN feedback_by BIGINT NULL;
