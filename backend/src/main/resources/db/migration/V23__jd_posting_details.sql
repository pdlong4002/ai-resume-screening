-- N36: thông tin đầy đủ của tin tuyển dụng. NULL = chưa điền (lương NULL = thỏa thuận; company_name NULL = lấy từ hồ sơ recruiter).
ALTER TABLE job_descriptions
    ADD COLUMN company_name VARCHAR(255) NULL,
    ADD COLUMN location VARCHAR(255) NULL,
    ADD COLUMN work_mode VARCHAR(20) NULL,
    ADD COLUMN employment_type VARCHAR(20) NULL,
    ADD COLUMN job_level VARCHAR(20) NULL,
    ADD COLUMN salary_min BIGINT NULL,
    ADD COLUMN salary_max BIGINT NULL,
    ADD COLUMN application_deadline DATE NULL;
