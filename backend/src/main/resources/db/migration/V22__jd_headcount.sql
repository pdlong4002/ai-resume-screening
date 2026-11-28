-- N34: số người cần tuyển của tin (NULL = không đặt). Tuyển đủ thì trang Tuyển dụng gợi ý đóng tin.
ALTER TABLE job_descriptions ADD COLUMN headcount INT NULL;
