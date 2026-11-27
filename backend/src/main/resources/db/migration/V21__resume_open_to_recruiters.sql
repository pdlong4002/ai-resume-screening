-- N28 (G134): ứng viên tự chọn công khai CV cho nhà tuyển dụng (mặc định tắt). CV công khai hiện trong "Ứng viên gợi ý".
ALTER TABLE resumes ADD COLUMN open_to_recruiters BOOLEAN NOT NULL DEFAULT FALSE;
