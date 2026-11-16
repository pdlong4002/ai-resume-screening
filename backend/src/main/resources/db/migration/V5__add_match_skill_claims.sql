-- =======================================================
-- Screenly - Database Migration V5: Candidate skill claims on match results (N1b)
-- claimed_skills: JSON array tên skill (canonical) ứng viên tự xác nhận là có
-- claimed_score : điểm "nếu tính các skill đã xác nhận". Điểm chính thức (score) KHÔNG đổi.
-- =======================================================

SET @exist_claimed_skills := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'match_results'
    AND COLUMN_NAME = 'claimed_skills');
SET @query_claimed_skills = IF(@exist_claimed_skills = 0,
    'ALTER TABLE match_results ADD COLUMN claimed_skills JSON NULL AFTER explanation',
    'SELECT 1');
PREPARE stmt_claimed_skills FROM @query_claimed_skills;
EXECUTE stmt_claimed_skills;
DEALLOCATE PREPARE stmt_claimed_skills;

SET @exist_claimed_score := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'match_results'
    AND COLUMN_NAME = 'claimed_score');
SET @query_claimed_score = IF(@exist_claimed_score = 0,
    'ALTER TABLE match_results ADD COLUMN claimed_score INT NULL AFTER claimed_skills',
    'SELECT 1');
PREPARE stmt_claimed_score FROM @query_claimed_score;
EXECUTE stmt_claimed_score;
DEALLOCATE PREPARE stmt_claimed_score;
