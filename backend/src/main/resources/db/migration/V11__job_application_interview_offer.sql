-- N5a (G83): pipeline ứng tuyển thêm 2 bước INTERVIEW (phỏng vấn) và OFFER (đề nghị nhận việc).
ALTER TABLE job_applications
    MODIFY status ENUM('APPLIED', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'OFFER', 'REJECTED')
        NOT NULL DEFAULT 'APPLIED';
