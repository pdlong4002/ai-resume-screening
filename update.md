# 🚀 Đề xuất Tính năng & Kế hoạch Nâng cấp (Feature Roadmap)

Tài liệu này ghi nhận các tính năng mở rộng sáng tạo, giải pháp khắc phục hạn chế thực tế và lộ trình nâng cấp trải nghiệm người dùng cho hệ thống **Screenly Platform**.

---

## 📌 Tính năng: What-If Skill Simulator & User Skill Override
*(Bộ mô phỏng điểm số theo kỹ năng & Xác nhận kỹ năng bổ sung)*

### 1. Bối cảnh & Vấn đề giải quyết (Problem Statement)
- **Hạn chế của AI Parsing & Skill Dictionary:**
  - Trong thực tế, các ứng viên thường viết kỹ năng lồng ghép bên trong các đoạn văn mô tả dự án (ví dụ: *"xây dựng hệ thống REST API với Spring Boot"*, *"triển khai cơ chế Authentication & Authorization bằng JWT"*).
  - Mặc dù mô hình LLM rất mạnh mẽ, nhưng vẫn tồn tại tỷ lệ sai sót nhỏ (~5–10%) khi bóc tách kỹ năng dạng text tự do, hoặc từ điển kỹ năng (`skill_aliases`) chưa kịp bao quát hết các biến thể từ ngữ (ví dụ: `RESTful APIs` vs `REST API`, `Java Core` vs `Java`).
  - Hệ quả: Một số kỹ năng ứng viên thực sự có nhưng lại bị đưa vào danh sách **Missing Requirements**, gây cảm giác điểm số chưa phản ánh đúng 100% năng lực.
- **Nhu cầu của Ứng viên (What-If Analysis):**
  - Ứng viên khi nhìn vào điểm số (ví dụ: 50/100) luôn có câu hỏi: *"Nếu mình học thêm công nghệ X, điểm của mình sẽ tăng lên bao nhiêu?"* hay *"Kỹ năng nào còn thiếu mang lại nhiều điểm số nhất để mình ưu tiên ôn tập?"*.

---

### 2. Mô tả Chi tiết Tính năng (Feature Specification)

#### A. Chức năng 1: User Skill Claim / Quick Override (Khắc phục khi AI bóc sót)
- **Giao diện:**
  - Trong cột **Missing Requirements (Màu đỏ)** ở trang [MatchResultPage](file:///frontend/src/pages/MatchResultPage.tsx), mỗi tag kỹ năng sẽ có thêm một nút nhỏ `+ Tôi có kỹ năng này` (hoặc icon dấu cộng `+`).
- **Cơ chế hoạt động:**
  - Khi ứng viên bấm vào:
    1. Kỹ năng đó lập tức được chuyển từ cột **Missing** sang cột **Matched (Màu xanh)**.
    2. Vòng tròn điểm số `ScoreCircle` và thanh tiến độ `ScoreBreakdownBars` tự động chạy animation tăng điểm ngay lập tức.
    3. Lưu trạng thái ghi đè (User Override) vào bản ghi kết quả match.

#### B. Chức năng 2: What-If Skill Simulator (Mô phỏng nâng cấp CV)
- **Giao diện:**
  - Hộp công cụ mô phỏng: *"Thử thêm kỹ năng để xem tiềm năng cải thiện điểm số"*.
  - Cho phép tích chọn 1 hoặc nhiều kỹ năng còn thiếu:
    - `[x] Java Core` (+6 điểm)
    - `[x] RESTful APIs` (+7 điểm)
    - `[x] PostgreSQL` (+5 điểm)
- **Hiển thị trực quan:**
  - Điểm số hiện tại vs. Điểm số sau khi bổ sung: **`50/100 ➔ 68/100 (+18 điểm)`**.
  - **Gợi ý ROI kỹ năng cao nhất (High-impact Skills):** Hệ thống sắp xếp danh sách các kỹ năng còn thiếu theo trọng số từ cao đến thấp để gợi ý ứng viên nên đầu tư thời gian học cái nào trước.

---

### 3. Ưu điểm Kỹ thuật (Technical Highlights)
1. **0 đồng Token (Zero API Cost):**
   - Bộ máy tính điểm `ScoringEngine` của dự án được triển khai bằng **Java Deterministic Engine**.
   - Việc tính lại điểm số chỉ là phép toán đại số dựa trên trọng số ($W_{skill}, W_{exp},...$), **hoàn toàn không cần gọi sang Gemini**, không tốn quota hay chi phí API.
2. **Tốc độ phản hồi tức thì (< 50ms):**
   - Có thể thực thi trực tiếp trên Frontend (Client-side simulation) hoặc gọi một endpoint backend siêu nhẹ, mang lại phản hồi mượt mà không có độ trễ.
3. **Trải nghiệm người dùng vượt trội (Actionable Career Roadmap):**
   - Biến một công cụ chấm điểm thụ động thành một **Cố vấn nghề nghiệp tương tác (Interactive Career Advisor)**.

---

### 4. Kế hoạch Triển khai (Implementation Steps)

- [ ] **Backend:**
  - Endpoint `POST /api/matches/{id}/simulate`: Nhận danh sách `simulatedSkillIds` bổ sung, gọi `ScoringEngine.calculateScore()` và trả về điểm số + breakdown mới.
  - Endpoint `PATCH /api/matches/{id}/claim-skill`: Cập nhật trạng thái người dùng tự xác nhận kỹ năng vào bảng `match_results`.
- [ ] **Frontend:**
  - Nâng cấp component [SkillsComparisonColumns.tsx](file:///frontend/src/components/Match/SkillsComparisonColumns.tsx) thêm hành động tương tác trên từng tag skill.
  - Bổ sung Drawer/Widget mô phỏng điểm số động trên [MatchResultPage.tsx](file:///frontend/src/pages/MatchResultPage.tsx).
