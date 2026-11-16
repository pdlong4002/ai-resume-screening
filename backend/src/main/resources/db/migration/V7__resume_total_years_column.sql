-- =======================================================
-- Screenly - Database Migration V7: resumes.total_years_experience (F5a, G34)
-- Số năm kinh nghiệm tách ra cột riêng để lọc Talent Pool bằng SQL
-- (trước đây phải load toàn bộ CV rồi đọc parsed_json trong bộ nhớ).
-- =======================================================

SET @exist_years := (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'resumes' AND COLUMN_NAME = 'total_years_experience');
SET @query_years = IF(@exist_years = 0,
    'ALTER TABLE resumes ADD COLUMN total_years_experience DOUBLE NULL AFTER parsed_json',
    'SELECT 1');
PREPARE stmt_years FROM @query_years;
EXECUTE stmt_years;
DEALLOCATE PREPARE stmt_years;

-- Backfill từ dữ liệu đã parse
UPDATE resumes
SET total_years_experience = CAST(JSON_UNQUOTE(JSON_EXTRACT(parsed_json, '$.totalYearsExperience')) AS DOUBLE)
WHERE parsed_json IS NOT NULL
  AND total_years_experience IS NULL
  AND JSON_TYPE(JSON_EXTRACT(parsed_json, '$.totalYearsExperience')) IN ('INTEGER', 'DOUBLE', 'DECIMAL');
