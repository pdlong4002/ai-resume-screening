-- =======================================================
-- Screenly - Database Migration V8: chế độ sàng lọc ẩn danh (N11a, G25)
-- Bật thì kết quả screening che tên, email, tên file, tên trường và text CV; chỉ còn điểm, breakdown và bằng chứng.
-- =======================================================

SET @exist_blind := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'screenings' AND COLUMN_NAME = 'blind_mode');
SET @query_blind = IF(@exist_blind = 0,
    'ALTER TABLE screenings ADD COLUMN blind_mode BOOLEAN NOT NULL DEFAULT FALSE AFTER status',
    'SELECT 1');
PREPARE stmt_blind FROM @query_blind;
EXECUTE stmt_blind;
DEALLOCATE PREPARE stmt_blind;
