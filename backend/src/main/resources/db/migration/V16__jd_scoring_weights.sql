-- N3 (G78): trọng số chấm điểm riêng cho từng JD, tính theo phần trăm (tổng 100).
-- Cả 4 cột NULL = dùng trọng số mặc định trong cấu hình (screenly.matching.weights).
ALTER TABLE job_descriptions
    ADD COLUMN weight_skill INT NULL,
    ADD COLUMN weight_semantic INT NULL,
    ADD COLUMN weight_experience INT NULL,
    ADD COLUMN weight_education INT NULL;
