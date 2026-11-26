-- N20 (G117): lịch phỏng vấn của một thẻ pipeline (một lịch hiện hành, sửa được). NULL = chưa đặt lịch.
ALTER TABLE job_applications
    ADD COLUMN interview_at TIMESTAMP NULL,
    ADD COLUMN interview_mode VARCHAR(20) NULL,
    ADD COLUMN interview_location VARCHAR(500) NULL,
    ADD COLUMN interview_message VARCHAR(1000) NULL;
