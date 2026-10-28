-- =======================================================
-- Screenly - Database Migration V4: Add profile fields to users table
-- =======================================================

-- 1. Add phone_number to users table
SET @exist_phone := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'users' 
    AND COLUMN_NAME = 'phone_number');
SET @query_phone = IF(@exist_phone = 0, 'ALTER TABLE users ADD COLUMN phone_number VARCHAR(50) NULL AFTER role', 'SELECT 1');
PREPARE stmt_phone FROM @query_phone;
EXECUTE stmt_phone;
DEALLOCATE PREPARE stmt_phone;

-- 2. Add title to users table
SET @exist_title := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'users' 
    AND COLUMN_NAME = 'title');
SET @query_title = IF(@exist_title = 0, 'ALTER TABLE users ADD COLUMN title VARCHAR(255) NULL AFTER phone_number', 'SELECT 1');
PREPARE stmt_title FROM @query_title;
EXECUTE stmt_title;
DEALLOCATE PREPARE stmt_title;

-- 3. Add company to users table
SET @exist_company := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'users' 
    AND COLUMN_NAME = 'company');
SET @query_company = IF(@exist_company = 0, 'ALTER TABLE users ADD COLUMN company VARCHAR(255) NULL AFTER title', 'SELECT 1');
PREPARE stmt_company FROM @query_company;
EXECUTE stmt_company;
DEALLOCATE PREPARE stmt_company;

-- 4. Add bio to users table
SET @exist_bio := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'users' 
    AND COLUMN_NAME = 'bio');
SET @query_bio = IF(@exist_bio = 0, 'ALTER TABLE users ADD COLUMN bio TEXT NULL AFTER company', 'SELECT 1');
PREPARE stmt_bio FROM @query_bio;
EXECUTE stmt_bio;
DEALLOCATE PREPARE stmt_bio;

