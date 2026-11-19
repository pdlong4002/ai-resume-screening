-- N18a (G103): pipeline tuyển dụng (docs/pipeline.md).
-- Mỗi dòng job_applications là một thẻ trong pipeline của một tin tuyển dụng, đến từ ứng viên tự nộp,
-- từ phiên lọc hồ sơ hoặc từ Kho ứng viên. candidate_id chỉ có khi ứng viên tự nộp.

ALTER TABLE job_applications
    MODIFY candidate_id BIGINT NULL,
    MODIFY status ENUM('APPLIED', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED')
        NOT NULL DEFAULT 'APPLIED',
    ADD COLUMN source ENUM('APPLICATION', 'SCREENING', 'TALENT_POOL') NOT NULL DEFAULT 'APPLICATION' AFTER status,
    ADD COLUMN stage_changed_at TIMESTAMP NULL AFTER source,
    ADD COLUMN rejection_reason VARCHAR(30) NULL AFTER stage_changed_at,
    ADD COLUMN recruiter_note TEXT NULL AFTER rejection_reason,
    ADD COLUMN added_by BIGINT NULL AFTER recruiter_note;

-- Hồ sơ cũ: coi thời điểm cập nhật cuối là lúc vào bước hiện tại. Giữ nguyên updated_at (cột có ON UPDATE).
UPDATE job_applications
SET stage_changed_at = COALESCE(updated_at, created_at),
    updated_at = updated_at;

-- Một CV chỉ có một thẻ cho mỗi tin tuyển dụng (dữ liệu local đã kiểm tra: không có dòng trùng).
ALTER TABLE job_applications
    ADD CONSTRAINT uq_job_app_jd_resume UNIQUE (jd_id, resume_id);

-- Lịch sử chuyển bước, cho cả recruiter (kèm người chuyển) và ứng viên (không kèm người chuyển).
CREATE TABLE IF NOT EXISTS application_stage_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL,
    from_status VARCHAR(30) NULL,
    to_status VARCHAR(30) NOT NULL,
    rejection_reason VARCHAR(30) NULL,
    actor_id BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_stage_events_app (application_id, created_at),
    CONSTRAINT fk_stage_events_app FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE
);
