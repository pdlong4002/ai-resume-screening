### Screenly — AI Resume Screening & Matching Platform | [GitHub](https://github.com/pdlong4002/screenly) *(2026 – Present, In Progress)*

- **Tech Stack**: Java 21, Spring Boot, Spring AI (ChatClient, EmbeddingModel, VectorStore), Redis Vector Store, MySQL, React, TypeScript, Docker
- Building a platform that scores how well a CV fits a job description: candidates get a fit score, matched/missing skills and CV suggestions; recruiters rank batches of CVs against a single JD.
- **AI Pipeline**: Designed an ingestion pipeline using Apache Tika for text extraction, Spring AI structured output to map LLM responses into typed Java records, skill normalization via an alias dictionary, and embeddings indexed in Redis Vector Store for semantic similarity search.
- **Explainable Scoring**: Designed a versioned, configurable 4-component formula (skills, semantic similarity, experience, education) computed deterministically in Java. The LLM never decides the score, it only writes explanations from computed matched/partial/missing skills, with a guardrail that drops any skill not present in the data.
- **Reliability & Safety**: Async batch screening with task tracking, exponential-backoff retries and idempotent re-runs; defended against prompt injection from untrusted CV content (delimited input, schema-validated output) and validated uploads by magic bytes.

---

### Bản Dịch Tiếng Việt (Tham khảo / Phỏng vấn)

### Screenly — Nền tảng Sàng lọc & So khớp CV Ứng viên bằng AI | [GitHub](https://github.com/pdlong4002/screenly) *(2026 – Hiện tại, Đang phát triển)*

- **Tech Stack**: Java 21, Spring Boot, Spring AI (ChatClient, EmbeddingModel, VectorStore), Redis Vector Store, MySQL, React, TypeScript, Docker.
- Xây dựng nền tảng chấm điểm mức độ phù hợp giữa CV và mô tả công việc (JD): Ứng viên nhận điểm tương thích, danh sách kỹ năng khớp/thiếu và gợi ý tối ưu hóa CV; Nhà tuyển dụng xếp hạng hàng loạt CV so với một JD duy nhất.
- **AI Pipeline**: Thiết kế luồng tiếp nhận dữ liệu sử dụng Apache Tika để bóc tách văn bản thô, tính năng Structured Output của Spring AI để ánh xạ phản hồi LLM thẳng vào các Java Records định kiểu chặt chẽ, chuẩn hóa kỹ năng thông qua bộ từ điển alias, và đánh chỉ mục vector embedding vào Redis Vector Store để tìm kiếm độ tương đồng ngữ nghĩa.
- **Explainable Scoring (Chấm điểm minh bạch & Giải thích được)**: Thiết kế công thức tính điểm 4 thành phần (kỹ năng, ngữ nghĩa, kinh nghiệm, học vấn) có thể cấu hình linh hoạt và quản lý theo phiên bản (versioned), được tính toán 100% bằng code Java thuần (Deterministic). LLM tuyệt đối không quyết định điểm số mà chỉ viết phần giải thích dựa trên danh sách kỹ năng khớp / bán phần / còn thiếu đã tính sẵn, kèm cơ chế guardrail tự động loại bỏ bất kỳ kỹ năng nào không tồn tại trong dữ liệu thực tế (chống hallucination).
- **Reliability & Safety (Độ tin cậy & An toàn hệ thống)**: Xử lý sàng lọc hàng loạt bất đồng bộ (Async batch screening) có theo dõi tiến trình tác vụ, cơ chế retry với exponential-backoff và đảm bảo tính idempotent; phòng chống tấn công Prompt Injection từ dữ liệu CV không đáng tin cậy (phân cách khối dữ liệu rõ ràng, kiểm duyệt schema đầu ra) và kiểm tra tính hợp lệ của file tải lên bằng Magic Bytes.
