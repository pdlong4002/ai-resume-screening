# Kết quả đo (thử nghiệm)

Số đo ngày 2026-11-29 trên máy dev (Windows 11, Java 21). Mỗi dòng ghi rõ cách đo để chạy lại được. Chỉ ghi vào CV những số có ở đây.

## 1. Độ chính xác AI bóc tách (A1)

Đo bằng `AiEvaluationRunner` (`./mvnw test -Dtest=AiEvaluationRunner -Deval=true`) với Gemini `gemini-3.5-flash`, 30 CV tự tạo (20 tiếng Anh, 10 tiếng Việt) có đáp án, 10 JD. Lần đo cuối 2026-11-27, sau khi sửa học vấn tiếng Việt và thêm alias skill.

| Chỉ số | Giá trị |
| --- | --- |
| Skill: precision / recall / F1 | 0.946 / 1.000 / **0.972** |
| Năm kinh nghiệm: sai số tuyệt đối trung bình | 0 năm (30/30 trong ±0.5) |
| Học vấn đúng | **30/30** |
| Tương quan xếp hạng với đáp án (Spearman, trung bình 10 JD) | 0.539; người phù hợp nhất đứng đầu ở 9/10 JD |

Giới hạn: dữ liệu và đáp án tự tạo, sạch hơn CV thật; đo không có điểm semantic. Kết quả AI của lần đo này được lưu sẵn ở `backend/src/main/resources/db/seed/demo/parsed` (thư mục cache `target/eval/cache` đã bị xóa khi chạy `mvnw clean`).

## 2. Tốc độ chấm điểm (không gọi AI)

Đo bằng `ScoringMetricsRunner` (`./mvnw test -Dtest=ScoringMetricsRunner -Dmetrics=true`): 30 CV × 10 tin = 300 cặp của dữ liệu demo, H2 trong bộ nhớ, 20 vòng sau 3 vòng khởi động, lấy trung vị.

| Phần đo | Cả 300 cặp | Mỗi cặp |
| --- | --- | --- |
| Công thức chấm (`ScoringEngine`, đầu vào đã nạp) | 23.5 ms | ~78 µs |
| Nạp đầu vào từ DB + chấm | 1.7 s | ~5.7 ms |

Nghĩa là phần tính điểm gần như không tốn thời gian; thời gian thật của một lần so khớp nằm ở embedding và lời giải thích của Gemini (mục 4). Phần nạp từ DB đọc skill từng CV / JD riêng lẻ, gom truy vấn sẽ nhanh hơn nếu cần chấm lô lớn (ví dụ "Ứng viên gợi ý" trên 200 CV).

## 3. Kiểm thử

| Chỉ số | Giá trị |
| --- | --- |
| Test backend (`./mvnw test`, JUnit 5) | **387 test, 0 lỗi** (2026-11-29) |
| Trong đó chạy trên MySQL 8.4 + Redis Stack thật (Testcontainers) | 5 test, Flyway chạy đủ migration V1–V27 |
| Test frontend | chưa có (kiểm tra bằng `tsc` + `oxlint` + `vite build`) |

Coverage chưa đo: dự án chưa có JaCoCo. Muốn có số này thì thêm plugin `jacoco-maven-plugin` (chỉ dùng lúc build), hỏi trước vì là công cụ ngoài spec.

## 4. Đo qua API thật (Gemini thật)

Đo 2026-11-29 trên backend đang chạy (MySQL local, Redis Stack trong Docker, chat `gemini-3.5-flash`, embedding `gemini-embedding-001`, Gemini miễn phí). Script gọi API từ máy dev (thời gian gồm cả HTTP): một tài khoản ứng viên tạm, 5 CV DOCX (3 tiếng Anh, 2 tiếng Việt, từ bộ A1) tải lên liền nhau, rồi so khớp mỗi CV với tin "Senior Java Backend Engineer": 1 lần đầu + 3 lần lặp. Tốn 10 lượt gọi chat Gemini (5 bóc tách CV + 5 lời giải thích), 0 lần phải thử lại. Dữ liệu đo đã xóa sau khi đo.

| Chỉ số | Giá trị |
| --- | --- |
| Xử lý 1 CV (tải lên → READY) | 54 / 54 / 138 / 144 / 146 s, trung vị **138 s** |
| Cả lô 5 CV (xử lý song song) | **146 s** (bằng CV chậm nhất) |
| Trong đó lời gọi Gemini bóc tách CV | trung bình 92 s, lâu nhất 140 s (`screenly.ai.call`, `extractJson`) |
| So khớp lần đầu (embedding + công thức + lời giải thích AI) | 6,2–8,4 s, trung vị **7,1 s** (lời giải thích Gemini trung bình 6,5 s) |
| So khớp lặp lại (trả từ cache / DB, không gọi AI) | 79–99 ms, trung vị **88 ms** (nhanh hơn khoảng 80 lần) |
| Cache vector truy vấn của JD | 4/5 lần trúng (chỉ lần đầu phải gọi embedding) |

Nhận xét: gần như toàn bộ thời gian xử lý CV là chờ Gemini bóc tách (model "flash" bản miễn phí, 5 lời gọi cùng lúc); phần của hệ thống (Tika, chuẩn hóa skill, lưu, chấm điểm) chỉ vài giây. Batch 50 CV chưa đo vì hạn mức miễn phí 20 lượt / ngày / model.

## Gợi ý câu ghi vào CV (dựa đúng số trên)

- "Bóc tách CV bằng LLM đạt F1 0.97 về kỹ năng và đúng 30/30 trình độ học vấn trên bộ đánh giá 30 CV song ngữ có đáp án."
- "Chấm điểm bằng công thức xác định (không để LLM cho điểm): ~78 µs mỗi cặp CV–JD."
- "387 test tự động, gồm test tích hợp với MySQL 8.4 và Redis qua Testcontainers."
- "Cache kết quả so khớp (Redis + DB, khóa theo phiên bản công thức): lần so khớp lặp lại 88 ms thay vì 7,1 s, không tốn thêm lượt gọi LLM."
- "Xử lý CV bất đồng bộ (upload trả 202, xử lý nền + theo dõi tiến độ): 5 CV xử lý song song xong trong thời gian của CV chậm nhất."
