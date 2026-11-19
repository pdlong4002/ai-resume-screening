-- F25 (G113): thẻ pipeline do recruiter thêm (từ Kho ứng viên / phiên lọc) mà CV thuộc một tài khoản ứng viên
-- thì gắn tài khoản đó, như thẻ ứng viên tự nộp (đưa vào Đã tuyển phải qua offer, ứng viên thấy đơn).
-- Mỗi ứng viên tối đa một thẻ mỗi tin: bỏ qua nếu họ đã có thẻ gắn tài khoản trong tin, và nếu họ có nhiều thẻ
-- chưa gắn trong cùng tin (khác CV) thì chỉ gắn thẻ tạo sớm nhất.
-- GROUP BY khiến bảng dẫn xuất được dựng riêng (không gộp), nên MySQL cho phép cập nhật chính bảng job_applications.
UPDATE job_applications ja
JOIN (
    SELECT MIN(a.id) AS id, r.owner_id AS owner_id
    FROM job_applications a
    JOIN resumes r ON r.id = a.resume_id
    JOIN users u ON u.id = r.owner_id
    WHERE a.candidate_id IS NULL
      AND u.role = 'CANDIDATE'
      AND NOT EXISTS (
          SELECT 1 FROM job_applications b
          WHERE b.jd_id = a.jd_id AND b.candidate_id = r.owner_id
      )
    GROUP BY a.jd_id, r.owner_id
) pick ON pick.id = ja.id
SET ja.candidate_id = pick.owner_id,
    ja.updated_at = ja.updated_at;
