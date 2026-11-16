-- =======================================================
-- Screenly - Database Migration V6: Batch screening progress + PARTIAL/FAILED status (F6, G29)
-- =======================================================

-- 1. Tiến độ xử lý task (dùng cho batch screening: đã xử lý x / tổng N, trong đó có bao nhiêu lỗi)
SET @exist_total := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'processing_tasks' AND COLUMN_NAME = 'progress_total');
SET @query_total = IF(@exist_total = 0,
    'ALTER TABLE processing_tasks ADD COLUMN progress_total INT NULL, ADD COLUMN progress_done INT NULL, ADD COLUMN progress_failed INT NULL',
    'SELECT 1');
PREPARE stmt_total FROM @query_total;
EXECUTE stmt_total;
DEALLOCATE PREPARE stmt_total;

-- 2. Trạng thái phiên screening: thêm PARTIAL (có CV lỗi) và FAILED (tất cả CV lỗi)
ALTER TABLE screenings
    MODIFY COLUMN status ENUM('PENDING', 'COMPLETED', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'PENDING';
