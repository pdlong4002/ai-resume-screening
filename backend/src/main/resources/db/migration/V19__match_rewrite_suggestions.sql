-- N23: lưu gợi ý viết lại CV (N2) theo từng kết quả so khớp để bấm lại không phải gọi Gemini (key miễn phí chỉ 20 lần / ngày).
ALTER TABLE match_results ADD COLUMN rewrite_suggestions TEXT NULL;
