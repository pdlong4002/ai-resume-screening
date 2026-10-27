-- =======================================================
-- Screenly - Database Migration V3: Add JD status and Job Applications table
-- =======================================================

-- 1. Add status to job_descriptions table
SET @exist := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'job_descriptions' 
    AND COLUMN_NAME = 'status');

SET @query = IF(@exist = 0, 'ALTER TABLE job_descriptions ADD COLUMN status VARCHAR(30) NOT NULL DEFAULT "OPEN"', 'SELECT 1');
PREPARE stmt FROM @query;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Create Job Applications table
CREATE TABLE IF NOT EXISTS job_applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    jd_id BIGINT NOT NULL,
    candidate_id BIGINT NOT NULL,
    resume_id BIGINT NOT NULL,
    note TEXT NULL,
    status ENUM('APPLIED', 'REVIEWING', 'SHORTLISTED', 'REJECTED') NOT NULL DEFAULT 'APPLIED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_job_app_jd (jd_id),
    INDEX idx_job_app_candidate (candidate_id),
    INDEX idx_job_app_resume (resume_id),
    CONSTRAINT fk_job_app_jd FOREIGN KEY (jd_id) REFERENCES job_descriptions(id) ON DELETE CASCADE,
    CONSTRAINT fk_job_app_candidate FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_job_app_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
