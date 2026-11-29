# Screenly · Sàng lọc và so khớp CV bằng AI

Screenly là hệ thống **tuyển dụng với sàng lọc CV bằng AI**: **nhà tuyển dụng** tải lên hàng loạt CV cho một vị trí, hệ thống đọc từng CV, chấm điểm theo JD và xếp hạng, rồi đưa người phù hợp qua các vòng phỏng vấn, offer đến khi nhận việc; **ứng viên** biết CV của mình khớp với một tin tuyển dụng đến đâu và cần bổ sung gì.

Ngoài ra, dự án đang phát triển thêm **kênh tìm việc ngay trên hệ thống** (nhà tuyển dụng đăng tin, ứng viên tìm và ứng tuyển), xem mục [Đang phát triển thêm](#đang-phát-triển-thêm).

Điểm khác biệt: **AI không chấm điểm**. Gemini chỉ đọc CV / JD thành dữ liệu có cấu trúc và viết lời giải thích; điểm số do một công thức xác định viết bằng Java tính, nên cùng dữ liệu luôn ra cùng điểm và giải thích được từng phần.

## Ảnh demo

| Lọc CV hàng loạt (nhà tuyển dụng) | Kết quả so khớp CV ↔ JD |
| --- | --- |
| ![Phiên lọc CV](docs/images/screening.png) | ![Kết quả so khớp](docs/images/match-result.png) |
| **Bảng tuyển dụng (nhà tuyển dụng)** | **Tìm việc trên hệ thống (đang phát triển)** |
| ![Bảng tuyển dụng](docs/images/pipeline-board.png) | ![Trang việc làm](docs/images/jobs.png) |

## Tính năng chính

**Nhà tuyển dụng**
- Tạo phiên lọc cho một vị trí (chọn JD có sẵn, JD mẫu hoặc dán JD), tải lên hàng loạt CV hoặc chọn từ Kho ứng viên; CV được xử lý nền, có thanh tiến độ.
- Bảng xếp hạng theo điểm, lọc theo khoảng điểm / quyết định, Shortlist hoặc loại, ghi chú, xuất CSV.
- Chế độ ẩn danh (che tên, email, trường học, nội dung CV; điểm và thứ hạng không đổi), so sánh 2–3 ứng viên cạnh nhau, thống kê phân bố điểm.
- Chỉnh trọng số chấm điểm theo từng vị trí.
- Bảng tuyển dụng kéo thả theo từng vị trí (xem xét → vòng trong → phỏng vấn → offer → đã tuyển): người được Shortlist đi thẳng vào bảng, lịch phỏng vấn và phiếu đánh giá, offer ứng viên tự nhận / từ chối, loại kèm lý do, báo cáo phễu.
- Thông báo trong app, mẫu tin nhắn, gửi email cho ứng viên (kể cả CV tự tải lên); ứng viên xác nhận trước khi CV do nhà tuyển dụng tải lên được gắn vào tài khoản của họ.

**Ứng viên**
- Tải CV (PDF / DOCX, kể cả CV dạng ảnh scan), AI đọc ra kỹ năng, kinh nghiệm, học vấn kèm bằng chứng trích từ CV.
- So khớp CV với một JD (dán JD, chọn tin có sẵn hoặc lấy từ link): điểm tổng, điểm từng phần, kỹ năng có / tương đương / thiếu.
- Gợi ý viết lại CV cho đúng JD, mô phỏng "nếu học thêm skill X thì điểm tăng bao nhiêu", theo dõi điểm qua các phiên bản CV.

**Chung**
- Đăng nhập bằng email hoặc Google, quên mật khẩu qua email, giao diện tiếng Việt / English.
- Admin: index lại vector, nhật ký thao tác, từ điển kỹ năng (duyệt / gộp alias).

## Đang phát triển thêm

Kênh tìm việc trên chính hệ thống, dùng lại phần chấm điểm CV ở trên (đã có bản chạy được, đang hoàn thiện):

- **Đăng tin**: nhà tuyển dụng đăng tin đầy đủ (công ty, địa điểm, lương, cấp bậc, hình thức, hạn nộp), đóng tin khi đủ người.
- **Tìm việc**: ứng viên tìm việc theo địa điểm, hình thức, mức lương, lưu tin, ứng tuyển bằng CV có sẵn và theo dõi đơn.
- **Gợi ý hai chiều**: việc làm hợp với CV của ứng viên; ứng viên phù hợp (kể cả CV công khai) cho tin của nhà tuyển dụng.

## Kiến trúc

![Kiến trúc Screenly](docs/diagrams/architecture.png)

- **Modular monolith** (Spring Boot 4, Java 21): code chia theo tính năng (`auth`, `resume`, `jd`, `matching`, `screening`, `skill`, `ai`, `task`…), mỗi tính năng có controller / service / repository / DTO riêng. Không dùng microservice.
- **Frontend**: React 19 SPA (Vite, TypeScript, Tailwind v4, TanStack Query, Zustand), bộ component UI riêng trong `frontend/src/ui`.
- **Dữ liệu**: MySQL 8.4 (schema quản lý bằng Flyway, 28 migration), Redis Stack cho cache kết quả, rate limit và vector store.
- **AI**: mọi lời gọi đi qua Spring AI (`ChatClient`, `EmbeddingModel`, `VectorStore`); chat dùng Gemini qua endpoint tương thích OpenAI, embedding dùng `gemini-embedding-001` (768 chiều).


## Pipeline xử lý

![Pipeline Screenly](docs/diagrams/pipeline.png)

1. **Xử lý CV (chạy nền)**: upload trả về ngay (`202` + `taskId`), giao diện hỏi tiến độ. Apache Tika trích chữ (CV scan thì Gemini đọc thẳng file PDF), Gemini trả JSON theo schema, validator làm sạch, kỹ năng được chuẩn hóa qua bảng alias, văn bản được chia theo section rồi lưu embedding vào Redis.
2. **So khớp**: kết quả đã có thì trả ngay từ cache / DB; chưa có thì tính điểm semantic, chạy công thức chấm điểm, rồi Gemini viết lời giải thích chỉ từ dữ kiện đã tính.
3. **Tuyển dụng**: người được Shortlist từ phiên lọc, ứng viên tự nộp hoặc lấy từ Kho ứng viên vào bảng của từng tin, đi qua các bước đến Đã tuyển; ở mỗi bước có thông báo và email.

### Chống AI bịa (hallucination)

- LLM **không bao giờ cho điểm**; điểm do `ScoringEngine` tính.
- CV / JD được đặt trong delimiter để chống prompt injection; output bắt buộc theo JSON schema rồi qua validator.
- Lời giải thích chỉ được nhắc kỹ năng có trong dữ liệu chấm điểm; kỹ năng lạ bị loại. Gợi ý viết lại CV bị loại nếu thêm kỹ năng hay con số không có trong câu gốc.

## Công thức chấm điểm

| Thành phần | Trọng số mặc định | Cách tính |
| --- | --- | --- |
| Kỹ năng | 45% | Kỹ năng bắt buộc / ưu tiên của JD so với kỹ năng đã chuẩn hóa của CV (có tính kỹ năng liên quan) |
| Semantic | 25% | Trung bình cosine của 3 đoạn CV khớp nhất với JD |
| Kinh nghiệm | 20% | Tỉ lệ số năm so với yêu cầu (tối đa 100%) kết hợp mức kỹ năng bắt buộc xuất hiện trong dự án / công việc |
| Học vấn | 10% | Bậc học so với yêu cầu |

Trọng số chỉnh được theo từng vị trí (tổng 100). Mỗi kết quả lưu kèm `formula-version`, đổi công thức thì kết quả cũ không bị lẫn vào.

## Số liệu đo được

| Chỉ số | Kết quả |
| --- | --- |
| AI bóc tách kỹ năng (30 CV song ngữ có đáp án) | F1 **0.972** (precision 0.946, recall 1.000) |
| AI nhận đúng học vấn | **30 / 30** |
| Công thức chấm điểm | khoảng **78 µs** mỗi cặp CV–JD |
| So khớp lần đầu / lặp lại (có cache) | **7,1 s** / **88 ms** |
| Test tự động (backend) | **391 test**, gồm test tích hợp MySQL 8.4 + Redis qua Testcontainers |

Đo trên máy dev với Gemini bản miễn phí; bộ đánh giá gồm 30 CV tự tạo có đáp án nên sạch hơn CV thật.

## Công nghệ

| Phần | Công nghệ |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Security (JWT), Spring Data JPA, Flyway, Spring AI, Apache Tika |
| Frontend | React 19, TypeScript 6, Vite 8, Tailwind CSS v4, TanStack Query, Zustand, react-hook-form + zod, Recharts |
| Dữ liệu | MySQL 8.4, Redis Stack (cache, rate limit, RediSearch vector store) |
| AI | Google Gemini (`gemini-3.5-flash`, `gemini-embedding-001`) qua Spring AI |
| Kiểm thử | JUnit 5, Mockito, Testcontainers, H2; `tsc` + oxlint cho frontend |

## Chạy dự án

**Cần có**: Java 21, Node 22, Docker (cho Redis), MySQL 8.4 (cài trên máy hoặc chạy Docker), một API key Gemini.

1. Tạo file cấu hình ở **thư mục gốc** repo (backend chỉ đọc file này):
   ```bash
   cp .env.example .env
   ```
   Điền ít nhất `DB_*`, `JWT_SECRET` (chuỗi ngẫu nhiên dài) và `GEMINI_API_KEY` / `LLM_API_KEY`.
   - Không để dòng `GEMINI_API_KEY=` trống: giá trị rỗng sẽ đè lên `LLM_API_KEY`.
   - Database tự tạo nếu chưa có (`createDatabaseIfNotExist=true`); Flyway tự chạy migration.
2. Bật Redis:
   ```bash
   docker compose up -d
   ```
   Muốn chạy cả MySQL bằng Docker thì bỏ comment khối `mysql` trong `docker-compose.yml`.
3. Chạy backend (API ở `http://localhost:8080`, Swagger ở `/docs`):
   ```bash
   cd backend
   ./mvnw spring-boot:run                                         # Windows: mvnw.cmd spring-boot:run
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo         # kèm dữ liệu demo (không gọi Gemini)
   ```
4. Chạy frontend (`http://localhost:5173`, tự chuyển `/api` sang backend):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

**Tài khoản demo** (profile `demo`, mật khẩu `Demo@123456`): `demo.candidate@screenly.dev`, `demo.recruiter@screenly.dev`. Tài khoản ADMIN được tạo lúc khởi động nếu đặt `ADMIN_EMAIL` và `ADMIN_PASSWORD`.

**Tùy chọn**
- *Email (quên mật khẩu, gửi email cho ứng viên)*: Gmail → bật xác minh 2 bước → tạo "Mật khẩu ứng dụng", điền `MAIL_USERNAME`, `MAIL_PASSWORD` (viết liền 16 ký tự). Để trống thì các chức năng email tự ẩn.
- *Đăng nhập Google*: Google Cloud Console → OAuth Client ID loại Web, thêm `http://localhost:5173` vào *Authorized JavaScript origins*, điền `GOOGLE_CLIENT_ID`. Không cần client secret.
- Gemini miễn phí giới hạn khoảng 20 lượt / ngày / model; dữ liệu demo đã có sẵn kết quả AI nên xem demo không tốn lượt.

## Kiểm thử

```bash
cd backend && ./mvnw test        # unit + integration (test tích hợp tự bỏ qua nếu Docker không chạy)
cd frontend && npm run build && npm run lint
```


## Cấu trúc thư mục

```text
backend/    Spring Boot (src/main/java/com/screenly/<tính năng>, db/migration, db/seed/demo)
frontend/   React SPA (pages, components, ui, services, locales)
docs/       ảnh demo và sơ đồ (images/, diagrams/)
```

## Tóm lại

Đọc hàng trăm CV bằng tay thì chậm, còn để AI tự chấm điểm thì khó tin và khó giải thích. Screenly chia việc rõ ràng:

- **AI đọc**: biến CV và JD thành dữ liệu có cấu trúc, kèm bằng chứng trích từ CV.
- **Công thức chấm**: cùng một CV và JD luôn ra cùng một điểm, và chỉ ra được điểm đến từ đâu.
- **Con người quyết định**: nhà tuyển dụng xem bảng xếp hạng, so sánh, rồi tự chọn ai đi tiếp.

---

<p align="center">
  <b>Screenly</b> · dự án cá nhân
  thiết kế và phát triển bởi <a href="https://github.com/pdlong4002">pdlong4002</a>  © 2026 
</p>
