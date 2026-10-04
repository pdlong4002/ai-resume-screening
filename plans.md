# Screenly — Implementation Roadmap & Execution Plan

> **Dự án:** Screenly — AI Resume Screening & Matching Platform  
> **Kiến trúc:** Modular Monolith (Package-by-Feature), Java 21, Spring Boot 3.5+/4.x, MySQL 8.4, Redis, React + Vite + Tailwind CSS.  
> **Nguyên tắc cốt lõi:** Tính điểm và so khớp kỹ năng **100% bằng code deterministic (Java)**; LLM chỉ dùng để bóc tách cấu trúc JSON và viết tóm tắt giải thích bám sát dữ liệu thực tế.

---

## 📊 Tiến độ tổng quan (Milestone Overview)

- [x] **Phase 0:** Khởi tạo hạ tầng, cấu hình và khung dự án (M0)
- [x] **Phase 1:** Xác thực người dùng, JWT & Phân quyền RBAC (M1.1)
- [ ] **Phase 2:** Pipeline tiếp nhận & Trích xuất dữ liệu CV / JD (M1.2)
- [ ] **Phase 3:** Từ điển kỹ năng & Chuẩn hóa Alias (M1.3)
- [ ] **Phase 4:** Matching Engine — Thuật toán tính điểm 4 thành phần & Giải thích (M1.4)
- [ ] **Phase 5:** Giao diện Ứng viên (Candidate Experience UI) (M1.5)
- [ ] **Phase 6:** Phân hệ Tuyển dụng — Batch Screening & Xếp hạng CV (M2)
- [ ] **Phase 7:** Redis Caching, Rate Limiting & Tối ưu hiệu năng (M3.1)
- [ ] **Phase 8:** Bảo mật chuyên sâu, Audit Log & Kiểm thử tự động (M3.2)
- [ ] **Phase 9:** DevOps, CI/CD, Triển khai & Đo lường số liệu CV (M3.3)

---

## 🛠 Chi tiết từng Phase & Task thực thi

---

### Phase 0: Khởi tạo hạ tầng, cấu hình và khung dự án (M0)
*Mục tiêu: Đưa toàn bộ hạ tầng cơ bản lên trạng thái sẵn sàng, CI xanh, Docker Compose chạy mượt.*

- [x] **0.1. Cấu hình Docker & Dịch vụ phụ trợ:**
  - [x] Tạo `docker-compose.yml` gồm MySQL 8.4 LTS (`utf8mb4_0900_ai_ci`) và Redis 7 Alpine có healthcheck.
  - [x] Tạo file cấu hình môi trường mẫu `.env.example`, `.env` và `.gitignore` đầy đủ.
- [x] **0.2. Khởi tạo Backend (Spring Boot 3.5+/4.x, Java 21):**
  - [x] Cập nhật `pom.xml`: Spring Web, Security, Data JPA, MySQL Connector, Validation, Redis, Lombok, MapStruct, Apache Tika, JJWT, SpringDoc OpenAPI (Swagger), Spring Dotenv, OpenCSV.
  - [x] Tạo khung thư mục theo **Modular Monolith (Package-by-Feature)**: `common/`, `auth/`, `resume/`, `jd/`, `skill/`, `matching/`, `screening/`, `task/`, `ai/`, `storage/` trong `com.screenly`.
- [x] **0.3. Xây dựng nền tảng dùng chung (`common/`):**
  - [x] `ApiResponse<T>` chuẩn hóa response API: `{ code, message, result }`.
  - [x] `PageResponse<T>` chuẩn hóa dữ liệu phân trang: `{ page, size, totalElements, totalPages, items }`.
  - [x] `ErrorCode` enum danh mục mã lỗi & HTTP status code tương ứng.
  - [x] `AppException` kế thừa `RuntimeException`.
  - [x] `GlobalExceptionHandler` với `@RestControllerAdvice` bắt và xử lý tập trung mọi ngoại lệ.
  - [x] `BaseEntity` với `@MappedSuperclass` tự động gán `createdAt` và `updatedAt`.
- [x] **0.4. Database Migration Baseline (Flyway):**
  - [x] Tạo migration baseline `V1__init_schema.sql` với toàn bộ 14 bảng theo ERD và spec.
- [x] **0.5. Khởi tạo Frontend (React + Vite + TypeScript):**
  - [x] Khởi tạo thư mục `frontend` bằng Vite (React + TS).
  - [x] Cài đặt Tailwind CSS, React Router, TanStack Query, Axios, Lucide React, Recharts.
- [x] **0.6. Kiểm tra & Tự động hóa CI:**
  - [x] Viết workflow GitHub Actions `.github/workflows/ci.yml` (Build & Test Backend + Frontend).
  - [x] Kiểm tra Swagger UI (`/swagger-ui.html`) và Actuator (`/actuator/health`).

---

### Phase 1: Xác thực người dùng, JWT & Phân quyền RBAC (M1.1)
*Mục tiêu: Hoàn thiện luồng đăng ký, đăng nhập, phân quyền 2 role CANDIDATE / RECRUITER và bảo mật phiên đăng nhập.*

- [x] **1.1. Module `auth` Domain & Repository:**
  - [x] Entity `User` (id, email, passwordHash, fullName, role, createdAt).
  - [x] Entity `RefreshToken` (id, userId, tokenHash, expiresAt, revoked).
  - [x] Enum `Role` (`CANDIDATE`, `RECRUITER`, `ADMIN`) trong package `auth/enums/`.
  - [x] `UserRepository` và `RefreshTokenRepository`.
- [x] **1.2. Bảo mật & JWT Service:**
  - [x] `JwtService`: Tạo access token ngắn hạn (~15 phút), refresh token dài hạn (~7 ngày).
  - [x] Lưu hash của refresh token trong DB; cơ chế Token Rotation và Revoke khi logout.
  - [x] `JwtFilter` trong `common/filter/` parse header `Authorization: Bearer <token>`.
  - [x] `SecurityConfig` trong `common/config/`: Stateless session, cấu hình CORS chặt chẽ, whitelist các endpoint public.
  - [x] `SecurityUtils`: Tiện ích lấy User ID / Email hiện tại đang đăng nhập.
- [x] **1.3. Service & Controller:**
  - [x] `AuthService` & `AuthServiceImpl`: Đăng ký tài khoản (mã hóa mật khẩu BCrypt), Đăng nhập, Làm mới token, Đăng xuất.
  - [x] DTOs: `RegisterRequest`, `LoginRequest`, `RefreshTokenRequest`, `AuthResponse`, `UserResponse`.
  - [x] `UserMapper` (MapStruct).
  - [x] `AuthController` với các API: `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me`.
- [x] **1.4. Kiểm thử Auth:**
  - [x] Test thủ công qua Swagger UI (`/swagger-ui.html`) và Postman: Sinh và xác thực JWT token, mã hóa BCrypt, đăng ký trùng email, đăng nhập sai mật khẩu, refresh token hết hạn / đã bị thu hồi (Token Rotation).
  - [x] Spring Boot Context Load Test (`ScreenlyApplicationTests`).

---

### Phase 2: Pipeline tiếp nhận & Trích xuất dữ liệu CV / JD (M1.2)
*Mục tiêu: Cho phép upload CV định dạng PDF/DOCX, trích xuất text qua Tika, gọi LLM parse ra JSON cấu trúc chuẩn theo cơ chế bất đồng bộ có kiểm soát.*

- [x] **2.1. Module Lưu trữ file (`storage/`):**
  - [x] Interface `FileStorage` (upload, download, delete).
  - [x] Triển khai `LocalFileStorage`: Lưu file vào thư mục upload local, mã hóa tên file bằng UUID tránh trùng lặp và path traversal.
- [x] **2.2. Kiểm tra tính hợp lệ của File Upload:**
  - [x] Validate MIME type và kiểm tra **magic bytes** thực tế (chỉ chấp nhận PDF và DOCX, dung lượng $\le$ 5MB).
- [x] **2.3. Quản lý tác vụ nền (`task/`):**
  - [x] Entity `ProcessingTask` (id, type, refId, ownerId, status, attempts, errorMessage, createdAt, updatedAt).
  - [x] Enums: `TaskStatus` (`PENDING`, `RUNNING`, `DONE`, `FAILED`), `TaskType`.
  - [x] `TaskTrackingService` cập nhật tiến trình và số lần thử lại (attempts).
  - [x] Cấu hình Spring `@Async` với `ThreadPoolTaskExecutor` dành riêng cho tác vụ AI.
  - [x] `TaskController`: Endpoint `GET /api/tasks/{id}` để Frontend polling trạng thái.
- [x] **2.4. Module AI Client (`ai/`):**
  - [x] Interface `LlmClient` bọc các phương thức gọi AI (Adapter Pattern).
  - [x] Triển khai `SpringAiLlmClient` sử dụng Spring AI `ChatClient` kết nối Gemini qua OpenAI-compatible API (`https://generativelanguage.googleapis.com/v1beta/openai`).
  - [x] Sử dụng Structured Output (`entity(Class)`) để parse JSON CV & JD thẳng vào Java Record/DTO.
  - [x] Triển khai `VectorStoreService` tích hợp Spring AI `VectorStore` (Redis VectorStore) để index văn bản CV/JD.
  - [x] Cấu hình Spring AI qua `application.yml` / biến môi trường (`GEMINI_API_KEY`, `LLM_MODEL`) và kiểm thử trực tiếp qua Swagger UI.
- [x] **2.5. Trích xuất Text & Chống Prompt Injection:**
  - [x] `TikaExtractionService`: Bóc tách text thô từ file PDF/DOCX bằng Spring AI Tika Document Reader & Apache Tika.
  - [x] `PromptTemplates`: Thiết kế prompt trích xuất CV/JD bọc nội dung trong khối phân cách rõ ràng, system instruction nhấn mạnh nội dung chỉ là dữ liệu, không thực thi mệnh lệnh.
  - [x] Bắt buộc LLM trả về đúng định dạng JSON Schema CV (mục 5.4) và JD (mục 5.5). Validate schema chặt chẽ.
- [x] **2.6. Pipeline CV & JD APIs:**
  - [x] `ResumeService`: Lưu bản ghi `resumes` với status `UPLOADED` $\rightarrow$ trigger async task trích xuất text $\rightarrow$ gọi LLM $\rightarrow$ lưu `parsed_json` $\rightarrow$ index vào `VectorStore` $\rightarrow$ status `READY`.
  - [x] `JobDescriptionService`: Nhận JD dạng text thô hoặc chọn JD mẫu (seed data) $\rightarrow$ gọi LLM trích xuất `parsed_json` $\rightarrow$ index vào `VectorStore`.
  - [x] Controller: `POST /api/resumes` (trả 202 Accepted + `taskId`), `GET /api/resumes/me`, `POST /api/jds`, `GET /api/jds/samples`.

---

### Phase 3: Từ điển kỹ năng & Chuẩn hóa Alias (M1.3)
*Mục tiêu: Xây dựng bộ từ điển chuẩn hóa kỹ năng thực tế, xử lý từ đồng nghĩa, phân loại kỹ năng và quan hệ tương đương (Partial match).*

- [x] **3.1. Entity & Repository module `skill/`:**
  - [x] Entity `Skill` (id, canonicalName, category).
  - [x] Entity `SkillAlias` (id, skillId, alias viết thường).
  - [x] Entity `SkillRelation` (skillId, relatedSkillId) thể hiện quan hệ tương đương (ví dụ: MySQL $\leftrightarrow$ PostgreSQL).
  - [x] Bảng nối: `resume_skills` và `jd_skills` (có cột `type`: REQUIRED / PREFERRED).
- [x] **3.2. Seed Data Kỹ năng:**
  - [x] Viết Flyway script seed ~200 kỹ năng IT phổ biến và các alias thông dụng (ví dụ: `springboot`, `spring-boot` $\rightarrow$ `Spring Boot`; `reactjs`, `react.js` $\rightarrow$ `React`).
  - [x] Seed các cặp kỹ năng quan hệ gần nhau trong `skill_relations` để hỗ trợ tính điểm Partial.
- [x] **3.3. Dịch vụ chuẩn hóa kỹ năng (`SkillService`):**
  - [x] Hàm chuẩn hóa: Nhận vào chuỗi skill thô $\rightarrow$ tra cứu alias $\rightarrow$ map về `canonicalName`.
  - [x] Xử lý fallback an toàn: Nếu skill chưa có trong từ điển, lưu dưới dạng `unmapped` mà không làm hỏng pipeline.
  - [x] Tích hợp bước chuẩn hóa vào luồng parse CV và JD ở Phase 2.

---

### Phase 4: Matching Engine — Thuật toán tính điểm & Giải thích (M1.4)
*Mục tiêu: Triển khai thuật toán tính điểm minh bạch (Deterministic), Semantic Match qua Spring AI VectorStore và sinh giải thích không bị hallucination.*

- [x] **4.1. Module So khớp Ngữ nghĩa (Spring AI VectorStore):**
  - [x] Tích hợp Spring AI `VectorStore` (Redis VectorStore) để tìm kiếm độ tương đồng giữa văn bản CV và JD.
  - [x] Lấy similarity score trực tiếp từ `vectorStore.similaritySearch()` của framework.
  - [x] Kiểm thử kết quả similarity search trực tiếp qua API và Swagger UI.
- [x] **4.2. Bộ máy tính điểm độc lập (`ScoringEngine`):**
  - [x] Đọc cấu hình trọng số từ `application.yml` (`screenly.matching.*`, `formulaVersion = v1`).
  - [x] **Thành phần Skill:** Tính điểm required (khớp = 1.0, tương đương/partial = 0.5, thiếu = 0.0) và preferred (trọng số 0.7 / 0.3).
  - [x] **Thành phần Semantic:** Similarity score từ Spring AI VectorStore, chuẩn hóa về thang điểm 0–100 dựa trên khoảng calibrated `[lo, hi]`.
  - [x] **Thành phần Experience:** Tính tỉ lệ số năm kinh nghiệm (`yearsRatio`) + tỉ lệ xuất hiện kỹ năng yêu cầu trong dự án (`projectRelevance`).
  - [x] **Thành phần Education:** So sánh bậc học vấn (Đạt/vượt = 100, dưới 1 bậc = 50, dưới 2 bậc = 0).
  - [x] **Renormalize:** Tự động điều chỉnh cân bằng lại tổng trọng số về 100% khi JD không yêu cầu một số tiêu chí.
- [x] **4.3. Sinh giải thích minh bạch (Anti-Hallucination):**
  - [x] Code Java xuất danh sách chính xác: `matched`, `partial` (kèm skill tương ứng), `missing`.
  - [x] Gửi danh sách kỹ năng đã tính toán này cho LLM viết đoạn văn `summary` và `suggestions`.
  - [x] Lớp bảo vệ (Guardrail): Kiểm tra nếu LLM sinh ra kỹ năng không nằm trong danh sách đầu vào thì tự động loại bỏ hoặc dùng mẫu fallback định sẵn.
- [x] **4.4. Lưu trữ & API Matching cho Candidate:**
  - [x] Entity `MatchResult`: Lưu `score`, `breakdown` (JSON), `explanation` (JSON), `formula_version`.
  - [x] Ràng buộc duy nhất: `unique(resume_id, jd_id, formula_version)`.
  - [x] API: `POST /api/matches` (nhận `resumeId`, `jdId`), `GET /api/matches/{id}`, `GET /api/matches/me`.

---

### Phase 5: Giao diện Ứng viên (Candidate Experience UI) (M1.5)
*Mục tiêu: Xây dựng giao diện web SaaS trực quan, hiện đại, mượt mà cho đối tượng ứng viên.*

- [x] **5.1. Khung dự án Frontend & Tầng kết nối API:**
  - [x] Thiết lập hệ thống Router (`react-router-dom`) và Auth Store (`zustand` quản lý login state, token, role, auto hydration).
  - [x] Cấu hình Axios instance tự động đính kèm Bearer token và cơ chế tự động refresh token với failed queue khi nhận HTTP 401.
  - [x] Xây dựng Layout ứng dụng: Sidebar, Navbar, Toast notifications (`sonner`), Modal (`ConfirmModal`), Skeleton loading states.
- [x] **5.2. Các màn hình chức năng chính:**
  - [x] **Trang Auth:** Đăng ký, Đăng nhập (giao diện phân biệt 2 role Candidate / Recruiter, 1-click test login).
  - [x] **Trang My Resume:** Upload file CV (kéo thả drag-and-drop), thanh tiến độ upload & phân tích qua background task polling, xem thông tin đã trích xuất (profile, học vấn, kinh nghiệm, danh sách skill), xóa CV có modal xác nhận.
  - [x] **Trang New Match:** Dán JD dạng text, chọn từ danh sách 5 JD mẫu có sẵn hoặc nhập link URL với hướng dẫn trực quan; chọn CV ứng viên; kích hoạt matching và chuyển trang mượt mà.
  - [x] **Trang Match Result:**
    - Vòng tròn hiển thị điểm tổng quan ấn tượng (`ScoreCircle`).
    - Thanh biểu đồ Breakdown 4 thành phần (`ScoreBreakdownBars`: Skill, Semantic, Experience, Education).
    - 3 cột trực quan (`SkillsComparisonColumns`): Kỹ năng khớp (Xanh), Kỹ năng tương đương (Vàng cam - kèm mapping), Kỹ năng còn thiếu (Đỏ).
    - Hộp gợi ý cải thiện CV và đánh giá tổng quan từ AI (`AiExplanationCard`).
  - [x] **Trang Match History:** Danh sách lịch sử các lần chấm điểm kèm tìm kiếm theo tiêu đề JD/tên CV, bộ lọc theo phân loại điểm (Cao, Trung bình, Thấp) và sắp xếp thời gian/điểm số.

---

### Phase 6: Phân hệ Tuyển dụng — Batch Screening & Xếp hạng CV (M2)
*Mục tiêu: Cung cấp giải pháp cho nhà tuyển dụng: nạp JD, upload hàng loạt CV, xếp hạng tự động, xem giải thích, phân loại và xuất báo cáo.*

- [x] **6.1. Module `screening` Backend:**
  - [x] Entity `Screening` (id, recruiterId, jdId, name, status, createdAt).
  - [x] Entity `ScreeningItem` (id, screeningId, resumeId, decision, note, decidedAt).
  - [x] Enums: `ScreeningStatus`, `ScreeningDecision` (`PENDING`, `SHORTLISTED`, `REJECTED`).
  - [x] `ScreeningService`:
    - [x] Tạo phiên screening kèm JD.
    - [x] Tiếp nhận upload batch 20–50 file CV cùng lúc $\rightarrow$ khởi tạo hàng đợi async task $\rightarrow$ tính điểm từng CV.
    - [x] Cập nhật quyết định (`decision`) và ghi chú (`note`) của nhà tuyển dụng cho từng ứng viên.
    - [x] Xuất file CSV báo cáo kết quả sàng lọc (`OpenCSV`).
- [x] **6.2. Recruiter APIs:**
  - [x] `POST /api/screenings`: Tạo phiên lọc hồ sơ mới.
  - [x] `POST /api/screenings/{id}/resumes`: Upload nhiều CV (Multipart) vào screening.
  - [x] `GET /api/screenings/{id}/results`: Lấy danh sách kết quả có phân trang, hỗ trợ sắp xếp theo điểm số (`sort=score,desc`), lọc theo khoảng điểm và trạng thái `decision`.
  - [x] `PATCH /api/screenings/{id}/items/{itemId}`: Cập nhật shortlist/reject/ghi chú.
  - [x] `GET /api/screenings/{id}/export.csv`: Download file CSV.
- [x] **6.3. Giao diện Recruiter Frontend:**
  - [x] **Trang Screenings:** Danh sách các chiến dịch tuyển dụng, trạng thái và ngày tạo.
  - [x] **Trang New Screening:** Tạo chiến dịch mới, nhập JD yêu cầu.
  - [x] **Trang Screening Detail:**
    - [x] Khu vực upload hàng loạt file CV kèm thanh hiển thị tiến độ xử lý thời gian thực.
    - [x] Bảng xếp hạng ứng viên phân trang, hiển thị điểm số, tag kỹ năng khớp, dropdown đổi trạng thái Shortlist/Reject.
    - [x] Drawer/Modal bên phải: Bấm vào 1 ứng viên để xem giải thích chi tiết (Breakdown, Matched/Missing skills, AI summary) mà không cần chuyển trang.
    - [x] Nút bấm xuất file CSV báo cáo một chạm.
    - [x] Biểu đồ phân bố điểm số ứng viên (Histogram bằng Recharts) giúp nhà tuyển dụng nắm bắt mặt bằng chung hồ sơ.

---

### Phase 7: Redis Caching, Rate Limiting & Tối ưu hiệu năng (M3.1)
*Mục tiêu: Giảm thiểu tối đa chi phí gọi LLM, tăng tốc độ phản hồi và bảo vệ hệ thống khỏi các hành vi spam API.*

- [ ] **7.1. Bộ nhớ đệm Redis Cache:**
  - [ ] Cấu hình Redis trong `common/config/RedisConfig.java`.
  - [ ] Cache kết quả matching: Key `match:{resumeId}:{jdId}:{formulaVersion}` kèm thời gian sống (TTL).
  - [ ] Cơ chế Cache Invalidation: Tự động xóa cache khi CV hoặc JD liên quan bị xóa hoặc cập nhật.
  - [ ] **Graceful Degradation:** Bắt lỗi kết nối Redis, nếu Redis gặp sự cố thì hệ thống tự động fallback truy vấn DB trực tiếp mà không làm sập ứng dụng.
- [ ] **7.2. Rate Limiting trên Redis:**
  - [ ] Xây dựng bộ đếm giới hạn tần suất gọi API (Token Bucket hoặc Sliding Window) lưu trong Redis.
  - [ ] Áp dụng Rate Limit cho các endpoint tiêu tốn tài nguyên và chi phí AI (`POST /api/resumes`, `POST /api/jds`, `POST /api/matches`, `POST /api/screenings/*/resumes`).
  - [ ] Trả về mã lỗi HTTP 429 Too Many Requests khi vượt hạn mức.
- [ ] **7.3. Tối ưu Async Worker & Retry Backoff:**
  - [ ] Cơ chế Retry có Exponential Backoff cho các lỗi mạng tạm thời hoặc mã lỗi 429/5xx từ nhà cung cấp LLM.
  - [ ] Đảm bảo tính Idempotent: Chạy lại task không sinh dữ liệu trùng lặp.

---

### Phase 8: Bảo mật chuyên sâu, Audit Log & Kiểm thử toàn diện (M3.2)
*Mục tiêu: Đảm bảo dữ liệu người dùng tuyệt đối an toàn, kiểm soát chặt chẽ quyền sở hữu dữ liệu và đạt độ tin cậy code cao.*

- [ ] **8.1. Kiểm soát quyền sở hữu (Ownership Authorization):**
  - [ ] Kiểm tra chặt chẽ ở tầng Service: Ứng viên A tuyệt đối không xem được CV/kết quả match của ứng viên B; Recruiter A không thể xem phiên screening của Recruiter B.
  - [ ] Trả về mã lỗi HTTP 403 hoặc 404 nhất quán khi truy cập trái phép.
- [ ] **8.2. Bảo mật File & Dữ liệu nhạy cảm:**
  - [ ] Xóa triệt để file vật lý trên đĩa khi người dùng xóa bản ghi CV.
  - [ ] Tuyệt đối không log toàn văn nội dung CV (raw text) ra console hoặc file log hệ thống (tuân thủ bảo vệ dữ liệu cá nhân).
- [ ] **8.3. Nhật ký kiểm toán (Audit Logging):**
  - [ ] Entity `AuditLog` lưu lại các hành động trọng yếu: Upload CV, Xóa CV, Shortlist/Reject ứng viên, Xuất CSV.
- [ ] **8.4. Kiểm thử chức năng thủ công & Dữ liệu mẫu:**
  - [ ] Chuẩn bị bộ dữ liệu mẫu trong `data/samples`: ~10 CV giả lập đa dạng (PDF, DOCX) và ~5 JD mẫu.
  - [ ] Kiểm thử thủ công toàn bộ luồng nghiệp vụ end-to-end trên Swagger UI (`/swagger-ui.html`) hoặc Postman.
  - [ ] Kiểm tra phân quyền truy cập giữa các role và thử nghiệm upload file giả mạo định dạng.

---

### Phase 9: DevOps, CI/CD, Triển khai & Đo lường số liệu CV (M3.3)
*Mục tiêu: Đóng gói ứng dụng chuyên nghiệp, tự động hóa build/deploy, đưa bản demo trực tuyến và thu thập số liệu thực tế để đưa vào CV.*

- [ ] **9.1. Đóng gói Docker Production:**
  - [ ] Viết Dockerfile Backend multi-stage build, tối ưu kích thước image và thiết lập `-XX:MaxRAMPercentage=75.0` cho JVM.
  - [ ] Viết Dockerfile Frontend build static file phục vụ qua Nginx.
  - [ ] `docker-compose.prod.yml` chạy trọn vẹn toàn bộ hệ thống bằng 1 lệnh duy nhất.
- [ ] **9.2. Triển khai bản Demo trực tuyến:**
  - [ ] Deploy Backend lên PaaS (Render / Railway / Fly.io).
  - [ ] Deploy Frontend lên Vercel / Netlify / Cloudflare Pages.
  - [ ] Kết nối MySQL và Redis Cloud (Aiven / Upstash / TiDB).
- [ ] **9.3. Hoàn thiện tài liệu dự án (README.md):**
  - [ ] Kiến trúc hệ thống & Sơ đồ Modular Monolith.
  - [ ] Sơ đồ quan hệ thực thể (ERD Mermaid).
  - [ ] Chi tiết công thức tính điểm & Cơ chế chống Hallucination của AI.
  - [ ] **Architectural Decision Record (ADR):** Giải thích rõ ràng *vì sao dùng Java tính Cosine thay vì Vector DB*, *vì sao chọn Spring `@Async` thay vì Kafka*.
  - [ ] Hướng dẫn cài đặt và khởi chạy dự án chỉ với một dòng lệnh (`docker compose up`).
  - [ ] Ảnh chụp màn hình và ảnh động GIF demo trực quan các tính năng chính.
- [ ] **9.4. Đo lường các chỉ số thực tế để đưa vào CV:**
  - [ ] Đo thời gian xử lý trung bình: 1 CV đơn lẻ vs. Batch 50 CV (giây).
  - [ ] Đo tỉ lệ chính xác khi bóc tách kỹ năng trên bộ CV mẫu (%).
  - [ ] Đo Cache Hit Rate của Redis và độ trễ trước/sau khi có cache.
  - [ ] Thống kê số lượng Unit & Integration tests và tỷ lệ bao phủ code (Coverage %).

---

## 🎯 Hướng dẫn làm việc cùng AI Agent (Prompting Guide)
Khi giao việc cho AI Agent (Antigravity):
1. Mỗi lượt prompt chỉ giao **đúng 1 mục nhỏ** (ví dụ: `Thực hiện task 0.1 và 0.2 trong plans.md`).
2. Sau khi AI hoàn thành và chạy test thành công (`./mvnw test`), cập nhật dấu `[x]` vào task tương ứng.
3. Không làm tắt, không nhảy cóc qua phase mới khi phase trước chưa hoàn tất.
