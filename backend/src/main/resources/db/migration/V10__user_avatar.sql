-- =======================================================
-- Screenly - Database Migration V10: ảnh đại diện (N14a, G95)
-- avatar_key: tên file trong thư mục ảnh (UUID + đuôi), NULL = chưa có ảnh.
-- avatar_visible_to_recruiters: ứng viên cho nhà tuyển dụng xem ảnh hay không, mặc định KHÔNG (bạn chọn 2026-11-18).
-- =======================================================

SET @exist_avatar := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'avatar_key');
SET @query_avatar = IF(@exist_avatar = 0,
    'ALTER TABLE users ADD COLUMN avatar_key VARCHAR(100) NULL AFTER bio',
    'SELECT 1');
PREPARE stmt_avatar FROM @query_avatar;
EXECUTE stmt_avatar;
DEALLOCATE PREPARE stmt_avatar;

SET @exist_visible := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'avatar_visible_to_recruiters');
SET @query_visible = IF(@exist_visible = 0,
    'ALTER TABLE users ADD COLUMN avatar_visible_to_recruiters BOOLEAN NOT NULL DEFAULT FALSE AFTER avatar_key',
    'SELECT 1');
PREPARE stmt_visible FROM @query_visible;
EXECUTE stmt_visible;
DEALLOCATE PREPARE stmt_visible;
