-- =======================================================
-- Screenly - Database Migration V9: phiên bản CV (N10a, G27)
-- previous_resume_id trỏ tới bản CV cũ hơn của cùng ứng viên, tạo chuỗi v1 -> v2 -> v3 để xem điểm thay đổi.
-- Xóa bản cũ thì chuỗi bị cắt tại đó (SET NULL), bản mới vẫn giữ nguyên.
-- =======================================================

SET @exist_prev := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'resumes' AND COLUMN_NAME = 'previous_resume_id');
SET @query_prev = IF(@exist_prev = 0,
    'ALTER TABLE resumes ADD COLUMN previous_resume_id BIGINT NULL AFTER screening_id, ADD INDEX idx_resumes_previous_resume_id (previous_resume_id), ADD CONSTRAINT fk_resumes_previous FOREIGN KEY (previous_resume_id) REFERENCES resumes(id) ON DELETE SET NULL',
    'SELECT 1');
PREPARE stmt_prev FROM @query_prev;
EXECUTE stmt_prev;
DEALLOCATE PREPARE stmt_prev;
