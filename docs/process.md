# Screenly: Nhật ký tiến độ

File này ghi lại tiến độ: đã làm đến đâu và bước tiếp theo là gì. Các mã như `F3`, `P1`, `N1` là mã mục trong `docs/improvements.md`.

## Quy trình làm việc

1. **Đề xuất:** Claude đề xuất các mục và ghi vào `docs/improvements.md`.
2. **Chọn:** bạn chọn **nhóm** (G01–G91, mỗi nhóm ≤ 45 phút, xem mục 5 của `improvements.md`) hoặc mã mục lẻ. Những gì bạn chọn được đưa vào **Hàng đợi** bên dưới.
3. **Làm:** khi bạn ra lệnh (ví dụ "làm G01" hoặc "làm G01–G03"):
   - Trước khi bắt đầu, Claude báo **tổng thời gian ước lượng** (lấy từ ⏱ trong `improvements.md`, chỉnh lại nếu đọc code thấy khác).
   - Claude làm đúng các mục đó, không làm sang mục khác. Gặp vấn đề ngoài phạm vi thì chỉ ghi lại để báo, không tự sửa.
   - Làm xong thì báo thời gian thực tế.
4. **Xong:** sau khi đã chạy test/build:
   - Tick `[x]` trong `improvements.md` và trong Hàng đợi.
   - Chuyển mục đó sang **Đã xong**.
   - Thêm một entry vào Nhật ký.

## Hàng đợi (đã chọn, chưa làm)

Chọn ngày 2026-11-29 (làm trước README):

- [x] **G145, G146** N40 gửi email cho ứng viên (thủ công)

Hẹn tối 2026-11-29 (bạn nhắc trước, **chỉ làm khi bạn bảo**):

- [ ] Chụp ảnh vài màn hình chính (dữ liệu demo) để đưa vào README
- [ ] **G71, G72** viết README kèm ảnh (+ F9)
- [x] Vẽ sơ đồ pipeline xử lý (CV → Tika → AI bóc tách → chuẩn hóa skill → vector → chấm điểm) và sơ đồ kiến trúc dự án

Lên kế hoạch 2026-11-28 (bạn yêu cầu ghi lại để làm ở phiên sau; thứ tự khuyên làm):

- [x] **G136, G137, G138** N36 form tạo / sửa tin đầy đủ (công ty, địa điểm, hình thức, loại hình, cấp bậc, lương, hạn nộp) + hiển thị + bộ lọc
- [ ] **G139** A10 năm kinh nghiệm đúng ngành (formula v5)
- [ ] **G140, G141** N37 gửi email thông báo (hỏi bạn trước vì thêm `spring-boot-starter-mail`)
- [x] **G143** N39 lưu việc làm
- [x] **G142** N38 mẫu tin nhắn cho ứng viên
- [x] **G144** T1 test nhập CV công khai vào phiên lọc
- Để sau theo ý bạn: README (chưa làm), Docker, deploy, R5, chatbot C1–C7.

Chọn ngày 2026-11-18 (bạn yêu cầu): sửa lỗi xóa trước, rồi ảnh đại diện.

- [x] **G94** F21 Kho ứng viên: ẩn nút xóa trên CV không thuộc recruiter
- [x] **G97** F22 thêm ứng viên từ Kho vào phiên lọc
- [x] **G95** N14a ảnh đại diện: backend
- [x] **G96** N14b ảnh đại diện: frontend

Chọn ngày 2026-11-18 (làm thẳng trên `main`):

- [x] **G98** N14c ảnh chủ CV ở Kho ứng viên
- [x] **G99** N15 thống kê cho cả phiên lọc hồ sơ

Chọn ngày 2026-11-19 (làm thẳng trên `main`):

- [x] **G100** N16 trang Tổng quan
- [x] **G101** N17 nhóm Quản trị (Reindex + Nhật ký)
- [x] Dọn 2 cảnh báo lint (`ScreeningDetailPage` sang React Query)
- [x] **G41** N6a API admin quản lý skill
- [x] **G42** N6b + A6b hàng chờ duyệt skill Unmapped (duyệt / gộp)
- [x] **G43** N6c tab Từ điển skill trong trang Quản trị

Chọn ngày 2026-11-19, đợt 2 (làm thẳng trên `main`; đã push 15 commit trước đó):

- [x] **G38** F11a Testcontainers (MySQL + Redis) + test chạy Flyway migration
- [x] **G39** F11b integration test upload → task → READY
- [x] **G81** N4a API so sánh 2–3 ứng viên
- [x] **G82** N4b FE màn so sánh ứng viên

Chọn ngày 2026-11-19, đợt 3 (làm thẳng trên `main`):

- [x] **G83** N5a thêm trạng thái INTERVIEW/OFFER + API đổi trạng thái
- [x] **G84** N5b thông báo in-app (bảng + API)
- [x] **G85** N5c FE pipeline ứng tuyển + chuông thông báo

Chọn ngày 2026-11-19, đợt 4: N18 pipeline tuyển dụng (thiết kế `docs/pipeline.md`, Q1–Q7 theo khuyến nghị). Mockup trước, duyệt xong mới code:

- [x] **G102** N18 mockup (<https://claude.ai/artifact/TzNEXgjub2YK4RaFniP5BH>, bạn duyệt 2026-11-19)
- [x] **G103** N18a migration + stage events
- [x] **G104** N18b API bảng theo tin
- [x] **G105** N18c đưa từ phiên lọc sang pipeline
- [x] **G106** N18d offer hai chiều
- [x] **G107** N18e FE trang Tuyển dụng
- [x] **G108** N18f FE kéo-thả + ngăn kéo thẻ
- [x] **G109** N18g FE nối Lọc hồ sơ + Tin tuyển dụng
- [x] **G110** N18h FE phía ứng viên + chuông recruiter

Chọn ngày 2026-11-19 (bạn chọn phương án B sau khi thử N18):

- [x] **G111** F23 luật quanh bước Đã tuyển
- [x] **G112** F24 bảng Tuyển dụng: mục Đã tuyển thu gọn, chuyển sang Offer = gửi offer
- [x] **G113** F25 thẻ từ Kho / phiên lọc gắn tài khoản ứng viên
- [x] **G114** F26 nhãn CV nhà tuyển dụng tải lên

Chọn ngày 2026-11-25:

- [x] **G115** F27 bớt thông báo khi recruiter chuyển bước
- [x] **G116** F28 mục Đã tuyển / Đã loại gọn lại

Chọn ngày 2026-11-26:

- [x] **G76** N2a API gợi ý viết lại bullet CV (có guardrail)
- [x] **G77** N2b FE hiển thị gợi ý viết lại CV
- [x] **G74, G75** N12 bookmarklet chấm JD trên web khác
- [x] **G78, G79, G80** N3 trọng số chấm điểm theo từng tin
- [x] **G10, G11, G12** A1 bộ dữ liệu + bộ chạy đánh giá AI (chờ chạy đủ một lần khi Gemini còn hạn mức)
- [x] **G117, G118** N20 lịch phỏng vấn
- [x] **G119–G123** F12 dọn phụ thuộc giữa module

Chọn ngày 2026-11-27:

- [x] **G124, G125** N21 so khớp bằng link tin tuyển dụng + sửa hướng dẫn bookmarklet

Nhánh `feat/vector-blind-history` (tách từ `feat/fit-report`), chọn ngày 2026-11-17:

- [x] **G03** F8 `ddl-auto: validate` · A3 temperature/model · thử structured output với Gemini thật
- [x] **G05** F1b Redis VectorStore
- [x] **G25** N11a ẩn danh trong screening (backend)
- [x] **G26** N11b công tắc ẩn danh (FE)
- [x] **G27** N10a match lại khi upload CV mới + API lịch sử điểm
- [x] **G28** N10b biểu đồ điểm theo phiên bản CV

Nhánh `feat/ui-rebuild` (tách từ `main`), chọn ngày 2026-11-18:

- [x] **U1** design tokens matcha, nền phẳng, focus bàn phím
- [x] **U2a** component form
- [x] **U2b** component hiển thị
- [x] **U3** khung app mới
- [x] **U4** Đăng nhập + Đăng ký
- [x] **U5** Cài đặt
- [x] **U6a** CV của tôi + modal upload
- [x] **U6c** Việc làm (khám phá, JD, ứng tuyển, Fit Report)
- [x] **U6b** modal CV đã phân tích + xem trước PDF
- [x] **U6d** Kết quả match phần 1: điểm, breakdown, skill + bằng chứng
- [x] **U6e** Kết quả match phần 2: What-If, lịch sử điểm, giải thích AI
- [x] **U6f** Lịch sử match + hộp thoại "So khớp mới" (U7)
- [x] **U6g** Tin tuyển dụng + danh sách ứng viên
- [x] **U6h** Lọc hồ sơ: danh sách + tạo phiên
- [x] **U6i** Chi tiết lọc hồ sơ phần 1: bảng xếp hạng, số liệu, ẩn danh
- [x] **U6j** Chi tiết lọc hồ sơ phần 2: drawer ứng viên, upload hàng loạt, import
- [x] **U6k** Kho ứng viên
- [x] **U8** dọn style cũ, rà i18n + mobile

Nhánh `fix/actuator-lock` (tách từ `main`), chọn ngày 2026-11-18:

- [x] **G93** F20 khóa `/actuator/**`

Nhánh `feat/section-chunks` (tách từ `main`), chọn ngày 2026-11-18:

- [x] **G13** A5a chia CV/JD thành chunk theo section
- [x] **G14** A5b index chunk, semantic = TB top-3 chunk, formula v4

Nhánh `feat/pdf-vision-fallback` (tách từ `main`), chọn ngày 2026-11-18:

- [x] **G45** A8b Gemini đọc thẳng PDF scan làm dự phòng

## Đang làm

- **Bàn giao 2026-11-29 (tối):** đã commit `0ce665a` (N36, N38, N39, T1, N7, N19, G68, G73, sửa phân quyền số ứng viên, làm đẹp thẻ tin + văn bản JD, dọn improvements.md), **chưa push**. Kiểm tra cuối: backend 389 test qua (Docker bật, V1–V27 trên MySQL 8.4), FE build + oxlint sạch. Còn: README (G71–G72, `README.md` đang rỗng), cập nhật `SPEC.md` cho V22–V27 + API mới (spec chưa có từ N34 trở đi), push. Bạn đã bỏ: deploy / Docker production, N37, G139, chatbot C1–C7, JaCoCo.
- **2026-11-29 (đợt 2):** xong N19 (liên kết CV recruiter tải lên với tài khoản ứng viên, V27), G68 (`docs/manual-test-checklist.md`), G73 (`docs/experiment.md` + `ScoringMetricsRunner`), dọn `improvements.md` (27.496 → 466 dòng, không mất dòng nào). **Chưa commit.** Docker bật: 387 test qua, V26–V27 đã chạy trên MySQL 8.4. Bạn chọn không deploy (bỏ cả G66–G70). Còn lại: README (G71–G72), commit + push, test tay theo checklist.
- **2026-11-29:** xong N7 (G86–G89: quên mật khẩu + đăng nhập Google), **chưa commit**. Thêm 2 thư viện `spring-boot-starter-mail`, `spring-security-oauth2-jose`. **V26 chưa chạy trên MySQL** (Docker tắt khi test). Muốn dùng: điền `MAIL_USERNAME` / `MAIL_PASSWORD` (mật khẩu ứng dụng Gmail) và `GOOGLE_CLIENT_ID` trong `.env` (xem `.env.example`); để trống thì chức năng tự tắt. Bạn quyết định bỏ N37 email thông báo, G139 (A10) và chatbot C1–C7.
- **2026-11-28 (khuya):** xong G136–G138 (N36) và G142–G144 (N38, N39, T1), **chưa commit**. Migration V23–V25 đã chạy trên MySQL 8.4 (test Flyway). Còn trong Hàng đợi: G139 (A10, formula v5), G140–G141 (N37 email, hỏi trước vì thêm `spring-boot-starter-mail`). Chưa xem bằng mắt: form tạo / sửa tin, gợi ý AI, bộ lọc Việc làm, nút Lưu tin + tab Việc đã lưu, mẫu tin nhắn (Cài đặt → Mẫu tin nhắn; ô chọn mẫu ở phỏng vấn / offer / loại).
- **Bàn giao 2026-11-28 (tối)** → đã push tới `645086a`. Hôm nay: N28b, N30 (A, B, C), N31, phiên lọc mẫu trong demo, N32 đóng tin đúng cách, N33 bảng là nơi quyết định duy nhất, N34 số lượng cần tuyển, N35 nộp lại sau khi rút đơn, ẩn Đã loại mặc định, nhắc tên công ty. Backend 376 test; migration tới V22 đã chạy trên MySQL 8.4.
  - **Phiên sau bắt đầu từ** mục "Hàng đợi" ở trên, ưu tiên **G136 → G137 → G138** (form tạo / sửa tin đầy đủ, bạn yêu cầu).
  - **Chưa xem bằng mắt:** gần như mọi tính năng từ 26/11 (bảng Tuyển dụng, lịch phỏng vấn, phiếu đánh giá, báo cáo, gợi ý, công khai CV, đóng tin, phiên lọc mẫu, so khớp bằng link, viết lại CV).
  - Chạy demo (PowerShell): `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"`; tài khoản `demo.recruiter@screenly.dev` / `demo.candidate@screenly.dev`, mật khẩu `Demo@123456`.
  - Gemini miễn phí: 20 lần / ngày / model, mở lại khoảng 14:00–15:00 giờ VN.
  - Ngoài repo (chưa commit): `my-cv/`, `cnn.excalidraw`, `info.md`, `results/`.

- **Bàn giao 2026-11-27 (tối)** → đã push lên GitHub. Từ 26/11: N2, N3, N12, N20–N27 (lịch phỏng vấn, so khớp bằng link + AI lọc, báo hết lượt AI, lưu kết quả AI, báo cáo tuyển dụng, phiếu đánh giá, gợi ý việc làm / ứng viên, dữ liệu demo), F12, F27, F28, A1 (+ sửa học vấn tiếng Việt, alias). Model chat `gemini-3.5-flash`. Backend 369 test.  - **Chưa chạy trên MySQL:** V19, V20 (Docker tắt khi chạy test). Bật Docker rồi `./mvnw test`.  - **Chưa xem bằng mắt:** gần như toàn bộ tính năng mới. Cách nhanh: `mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"`, đăng nhập `demo.recruiter@screenly.dev` / `demo.candidate@screenly.dev` (mật khẩu `Demo@123456`).  - **Hạn mức Gemini miễn phí:** 20 lần / ngày / model, mở lại khoảng 14:00–15:00 giờ VN.  - **Còn lại:** năm kinh nghiệm chỉ tính đúng ngành (A1 chỉ ra), N7, N19; để cuối: README, Docker, deploy, R5, chatbot.  - Ngoài repo (không commit): `my-cv/`, `cnn.excalidraw`, `zalo-ai-datamate/` (nên chuyển ra ngoài repo).
- **Bàn giao 2026-11-26 (tối)** → đã làm F27, F28, N2, N12, N3, A1 (code + dữ liệu), N20 lịch phỏng vấn, F12 dọn phụ thuộc module. Commit local tới `2aee27e`, **chưa push** (5 commit sau `daf560c`).
  - A1 đã có số liệu (2026-11-27, gemini-3.5-flash), sau khi sửa học vấn tiếng Việt + alias: skill F1 0.972 (P 0.946, R 1.0), năm MAE 0, học vấn 30/30, Spearman 0.539. Còn lại: engine tính tổng năm cả ngành cũ (người đổi ngành điểm cao).
  - V16, V17 đã chạy được trên MySQL 8.4 (integration test qua Docker, 2026-11-27: 340 test, Skipped 0). DB local MySQL90 sẽ được Flyway áp V15–V17 khi chạy backend lần tới.
  - **Chưa xem bằng mắt:** bảng Tuyển dụng (N18), N2 viết lại CV (Gemini thật), bookmarklet N12, hộp thoại trọng số N3, lịch phỏng vấn N20, F28.
  - **Còn trong backlog:** N7 đăng nhập Google + quên mật khẩu (cần Google Cloud + email gửi), N19. Để cuối theo ý bạn: README (G71–G72), Docker (G66–G67), test tay Swagger (G68), deploy (G69–G70), R5 số liệu cho CV, chatbot C1–C7.
  - Ngoài repo: `my-cv/` và `cnn.excalidraw` chưa commit (chờ bạn quyết). Hạn mức Claude tuần này còn khoảng 40% lúc bắt đầu buổi tối 26/11.
- **Bàn giao 2026-11-19 (tối) → N18 pipeline tuyển dụng XONG (G102–G110) + sửa sau khi thử: F23 (G111), F24 (G112), F25 (G113), F26 (G114); tất cả đã push.**
  - Thiết kế: `docs/pipeline.md` (Q1–Q7 theo khuyến nghị + 2 luật chốt khi code ở mục 4). Mockup đã duyệt: <https://claude.ai/artifact/TzNEXgjub2YK4RaFniP5BH>.
  - Recruiter: trang **Tuyển dụng** `/pipeline` (bảng cột, kéo-thả, "Chuyển sang…", ngăn kéo thẻ có offer / ghi chú / lịch sử), nút "Đưa vào tuyển dụng" ở Lọc hồ sơ, "Mở bảng Tuyển dụng" ở danh sách ứng viên của tin, chuông thông báo khi ứng viên trả lời offer. Ứng viên: thẻ offer Nhận/Từ chối, lịch sử đơn, rút đơn = Đã loại (cả trang Đơn ứng tuyển và Việc làm).
  - Sửa thêm sau khi bạn thử: F23 luật Đã tuyển, F24 bảng 5 cột + mục Đã tuyển thu gọn + chuyển sang Offer = gửi offer, F25 thẻ gắn tài khoản ứng viên chủ CV (V15), F26 nhãn "CV nhà tuyển dụng tải lên". DB local đang ở V14; lần chạy backend tới Flyway áp V15 (đã chạy thử: 0 thẻ cần gắn).
  - Để sau (backlog): N19 liên kết CV recruiter tải lên với tài khoản ứng viên, có ứng viên xác nhận; gửi email khi có offer (cần SMTP, gần N7a).
  - **Chưa xem bằng mắt** toàn bộ N18 (checklist mục N18).
  - **Ổ C: gần đầy** (0 → ~0,6 GB trong buổi tối). Docker giữ ~70 GB; bạn quyết định **không xóa** (2026-11-19). Khi đầy: `npm run …` lỗi ENOSPC, chạy thẳng `node_modules/.bin/oxlint`, `tsc`, `vite`.
  - Đề xuất tiếp (chờ bạn chọn): xem tay N18 + checklist; G71–G72 README; G10–G12 bộ đánh giá AI (cần ~30 CV + 10 JD mẫu); C1+ trợ lý AI; G66–G70 Docker + deploy; N19.
- **Bàn giao 2026-11-19 (đợt 3):** làm thẳng trên `main` (không tách nhánh, ít commit). Đã push lên GitHub toàn bộ, gồm G38–G39, G81–G82 và G83–G85 (bạn để Claude quyết việc push sau N5).
  - Trên `main` có: UI rebuild U1–U8, G93, G13–G14 (formula v4), G45, G94–G101 (sửa xóa/thêm ứng viên, ảnh đại diện V10, thống kê cả phiên, Đơn ứng tuyển, Trợ giúp, nút Xem JD, Tổng quan, Quản trị: Reindex + Nhật ký), G41–G43 (Từ điển skill), G38–G39 (Testcontainers), G81–G82 (so sánh ứng viên), G83–G85 (pipeline ứng tuyển INTERVIEW/OFFER V11 + thông báo in-app V12). Lint frontend 0 cảnh báo; backend 304 test qua (5 integration test chạy trên Docker, V1–V12 trên MySQL 8.4).
  - **Migration mới V11, V12:** lần chạy backend tới trên MySQL90 local, Flyway tự áp dụng.
  - Đề xuất tiếp (chờ bạn chọn): G71–G72 README (R4 + F9); G10–G12 bộ đánh giá AI (cần ~30 CV + 10 JD mẫu); C1+ trợ lý AI; G66–G70 đóng gói Docker + deploy.
  - Chưa xem giao diện bằng mắt (kể cả mobile). Checklist test bên dưới.
  - Mockup đã duyệt: <https://claude.ai/artifact/GFC1s4ksjnYrYSHUdZdTsN>
- **formula v4** (A5b, G14): semantic tính trên chunk section (TB top-3). Match cũ (v2, v3) vẫn giữ; lần match tiếp theo tính lại theo v4 (tốn 1 lời gọi Gemini cho explanation mỗi cặp).
- **Reindex (làm một lần sau khi chạy backend):** đăng nhập ADMIN (`admin_e2e@example.com` / `AdminPass123!`) → menu **Quản trị** → **Reindex ngay**, để CV/JD cũ được chia chunk và có semantic score.
- **Integration test (G38–G39):** `ContainersIntegrationTest` khởi động MySQL 8.4 + Redis Stack bằng Testcontainers, cần Docker Desktop đang chạy; không có Docker thì các test này tự bỏ qua. Lần đầu tải image mất ~1–2 phút.
- **`.env`:** backend chỉ đọc `.env` ở thư mục gốc. `backend/.env` cũ đã đổi thành `backend/.env.old` (git ignore).
- Tài khoản dev: `recruiter@screenly.ai` / `candidate@screenly.ai`, mật khẩu `password123`; admin test `admin_e2e@example.com` / `AdminPass123!`.
- File CV: luôn lưu ở `uploads/resumes` của gốc repo. Trong đó có 12 file của DB cũ (đã xóa ở G03), không còn bản ghi nào trỏ tới; xóa được nếu không cần.
- **Test app trên máy local** (bạn tự chạy). Môi trường: Redis chạy trong Docker (`redis/redis-stack`), MySQL là bản cài trên Windows (service `MySQL90`, cổng 3306).
  - Checklist:
    - [x] Backend khởi động, Flyway chạy V1–V9 trên MySQL 9.0 (Claude đã kiểm tra)
    - [x] Flyway V1–V10 + `ddl-auto: validate` trên MySQL 8.4, upload → READY trên Redis Stack thật (G38–G39, test tự động)
    - [ ] Upload CV và xem panel bằng chứng skill
    - [ ] What-If simulator và claim skill
    - [ ] Fit Report trước khi ứng tuyển và trong danh sách ứng viên của recruiter
    - [ ] Tiến độ batch và badge trạng thái
    - [ ] PDF scan (G45): tải một CV PDF dạng ảnh/scan, kiểm tra Gemini đọc được chữ và CV thành READY; nếu Gemini từ chối file thì vẫn báo lỗi rõ ràng "scanned image". Chưa thử với Gemini thật: endpoint OpenAI-compatible của Gemini có nhận phần `file` (PDF base64) hay không cần xác nhận ở bước này
    - [ ] Phân trang talent pool
    - [ ] Semantic score có điểm (không còn "N/A") và vẫn còn sau khi restart backend
    - [ ] Công tắc ẩn danh trong screening: tên/email/file bị che, điểm và thứ hạng không đổi
    - [ ] Upload CV mới, chọn "Đây là bản mới của", rồi xem biểu đồ điểm trong trang kết quả match
    - [ ] Kho ứng viên (recruiter): "Tải CV lên" nhiều file, xem trạng thái từng file và danh sách tự cập nhật
    - [ ] (N14) Ảnh đại diện: tải/đổi/xóa trong Cài đặt (ảnh hiện ở thanh trên); ứng viên bật "Cho nhà tuyển dụng xem ảnh" rồi recruiter (có JD ứng viên đã ứng tuyển) thấy ảnh ở danh sách ứng viên và bảng xếp hạng; tắt đi hoặc phiên bật ẩn danh thì không thấy
    - [ ] (G14) Sau reindex: xóa một CV rồi kiểm tra Redis không còn chunk của nó (`FT.SEARCH screenly-index "@resumeId:[ID ID]"` trả 0). Đã xem bytecode Spring AI 2.0.1 (`LIMIT 0 1000` rồi xóa từng key) nhưng chưa chạy trên Redis thật
    - [ ] Tổng quan, Quản trị (Reindex / Nhật ký / Từ điển skill), Đơn ứng tuyển, Trợ giúp
    - [ ] (N4) Chi tiết phiên lọc: tick 2–3 ứng viên → thanh "So sánh" ở đáy → hộp thoại so sánh (điểm, thành phần, năm KN, học vấn, bảng skill JD); bật ẩn danh rồi mở lại thì không thấy tên
    - [ ] (N5) Recruiter mở danh sách ứng viên của tin tuyển dụng, đổi trạng thái (Phỏng vấn, Nhận offer…); ứng viên thấy chấm đỏ trên chuông (tối đa ~1 phút), bấm vào mở Đơn ứng tuyển và thấy thanh tiến trình đúng bước
    - [ ] (N18) Trang Tuyển dụng: chọn tin, kéo thẻ giữa các cột (Chrome + Firefox), "Chuyển sang…", thẻ có tài khoản không kéo được vào Đã tuyển; ngăn kéo: loại kèm lý do, gửi offer (ngày bắt đầu, hạn trả lời, lương), rút offer, ghi chú, lịch sử; "Thêm ứng viên" từ Kho; mobile: các bước thành tab

## Đã xong

- [x] **G01** (F3 + F10), 2026-11-16
- [x] **G01b** (F13), 2026-11-16
- [x] **G02** (F4 + A2), 2026-11-16
- [x] **G02b** (F14), 2026-11-16
- [x] **G02c** (F15), 2026-11-16
- [x] **G04** (P6 + F1a), 2026-11-16
- [x] **G06** (P1a), 2026-11-16
- [x] **G09** (A4), 2026-11-16. Chế độ `response_format` chưa thử với Gemini thật, sẽ làm trong G03.
- [x] **G15–G18** (N1 What-If Simulator + claim skill), 2026-11-16
- [x] **G02d** (F16 + F17), 2026-11-16
- [x] **G29 + G30** (F6 + P5 batch screening), 2026-11-16
- [x] **G33 + G34 + G35** (P4 + F5: phân trang SQL, talent pool), 2026-11-16
- [x] **G40** (A6a fuzzy skill), **G44** (A8a chất lượng text), **G36 + G37** (F7 audit log), 2026-11-16
- [x] **G47 + G48** (P7: tách ScreeningDetailPage, React Query polling, memo), 2026-11-16
- [x] **G19 + G20 + G21 + G24** (N9 bằng chứng skill, A7 lời giải thích dựa trên bằng chứng), 2026-11-17
- [x] **G22 + G23** (N8 Fit Report), 2026-11-17
- [x] **G03** (F8 + A3 + phần còn lại A4), **G05** (F1b), **G25 + G26** (N11 ẩn danh), 2026-11-17
- [x] **G27 + G28** (N10 lịch sử điểm theo phiên bản CV), 2026-11-17
- [x] **G91** (F19 chặn xem CV gốc khi ẩn danh), 2026-11-17
- [x] **G90** (F18 Redis cache + rate limit), **G07** (P1b + F1c), **G08** (P2), 2026-11-17
- [x] **G92** (N13 tải nhiều CV vào Kho ứng viên), 2026-11-17
- [x] **G46** (A9 metrics AI), **G31 + G32** (P3 tạo JD chạy nền, F2 so khớp project bằng id skill, formula v3), 2026-11-17
- [x] **U1, U2a, U2b, U3** (design tokens matcha, bộ component `src/ui`, khung app mới), 2026-11-18
- [x] **U4, U5** (đăng nhập/đăng ký chia đôi màn hình, cài đặt mới), 2026-11-18
- [x] **U6a, U6c** (CV của tôi + upload, trang Việc làm + chi tiết JD + ứng tuyển), 2026-11-18
- [x] **U6b, U6d** (modal CV + xem CV, kết quả match phần 1), 2026-11-18
- [x] **U6e, U6f** (kết quả match phần 2, lịch sử match + hộp thoại So khớp mới), 2026-11-18
- [x] **U6g** (Tin tuyển dụng + danh sách ứng viên), 2026-11-18
- [x] **U6h** (danh sách + tạo phiên lọc hồ sơ), 2026-11-18
- [x] **U6i, U6j, U6k** (chi tiết phiên lọc hồ sơ, Kho ứng viên), 2026-11-18
- [x] **U8** (dọn dẹp: style cũ, i18n, mobile), 2026-11-18
- [x] **G93** (F20 khóa actuator), 2026-11-18
- [x] **G13, G14** (A5 chunk section + semantic top-3, formula v4), 2026-11-18
- [x] **G45** (A8b Gemini đọc PDF scan), 2026-11-18
- [x] **G94** (F21 xóa CV ở Kho ứng viên), **G97** (F22 thêm ứng viên từ Kho vào phiên), **G95, G96** (N14a–b ảnh đại diện), 2026-11-18
- [x] **G98** (N14c ảnh ở Kho ứng viên), **G99** (N15 thống kê cả phiên lọc), 2026-11-18
- [x] **G100** (N16 Tổng quan), **G101** (N17 Quản trị: Reindex + Nhật ký), 2026-11-19
- [x] **G41, G42, G43** (N6 + A6b từ điển skill cho ADMIN), 2026-11-19
- [x] **G38, G39** (F11 Testcontainers: migration MySQL 8.4 + luồng upload → READY), **G81, G82** (N4 so sánh ứng viên), 2026-11-19
- [x] **G83, G84, G85** (N5 pipeline ứng tuyển INTERVIEW/OFFER + thông báo in-app), 2026-11-19
- [x] **G102** (N18 mockup), **G103, G104, G106** (N18 lượt 1: backend pipeline + offer), 2026-11-19
- [x] **G105, G107, G108** (N18 lượt 2: phiên lọc → pipeline, trang Tuyển dụng, kéo-thả, ngăn kéo thẻ), 2026-11-19
- [x] **G109, G110** (N18 lượt 3: nối Lọc hồ sơ + Tin tuyển dụng vào pipeline, offer phía ứng viên, chuông recruiter) → **N18 xong**, 2026-11-19
- [x] **G111** (F23 luật quanh bước Đã tuyển), 2026-11-19
- [x] **G112** (F24 bảng 5 cột + mục Đã tuyển thu gọn, chuyển sang Offer = gửi offer), 2026-11-19
- [x] **G113** (F25 thẻ từ Kho / phiên lọc gắn tài khoản ứng viên), 2026-11-19
- [x] **G114** (F26 nhãn CV nhà tuyển dụng tải lên), 2026-11-19
- [x] **G115** (F27 chỉ báo ứng viên khi lần đầu vào Phỏng vấn / bị loại), 2026-11-25
- [x] **G116** (F28 mục Đã tuyển / Đã loại hiện 5 người mới nhất), 2026-11-25
- [x] **G76, G77** (N2 gợi ý viết lại CV theo JD) → **N2 xong**, 2026-11-26
- [x] **G74, G75** (N12 bookmarklet chấm JD trên web khác) → **N12 xong**, 2026-11-26
- [x] **G78, G79, G80** (N3 trọng số chấm điểm theo từng tin) → **N3 xong**, 2026-11-26
- [x] **G136–G138** (N36 form tạo / sửa tin đầy đủ), 2026-11-28
- [x] **G142–G144** (N38 mẫu tin nhắn, N39 lưu việc làm, T1 test nhập CV công khai), 2026-11-28
- [x] **G86–G89** (N7 quên mật khẩu + đăng nhập Google), 2026-11-29
- [x] **G145, G146** (N40 gửi email cho ứng viên, thủ công), 2026-11-29
- [x] **N19** (liên kết CV recruiter tải lên với tài khoản ứng viên), **G68** (checklist test tay Swagger), **G73** (số liệu cho CV), 2026-11-29

## Cách ghi Nhật ký

Mỗi lần làm xong, thêm một entry mới lên **đầu** phần Nhật ký bên dưới, theo mẫu:

```
### YYYY-MM-DD: <mã mục> <tên ngắn>
- Thời gian: ước lượng ~X phút / thực tế ~Y phút
- Đã làm: ...
- File chính: ...
- Kiểm tra: (test hoặc build đã chạy, kết quả)
- Còn lại / lưu ý: ...
```

---

## Nhật ký

### 2026-11-29: sửa CI đỏ (ScreeningCompareTest) + README chốt trọng tâm
- CI lỗi `ScreeningCompareTest.clean`: xóa `skills` bị khóa ngoại từ `skill_aliases`. Nguyên nhân: `SkillServiceImpl.normalizeSkills` tự tạo alias cho skill chưa có trong từ điển, test khác (không transactional) để lại alias; trên máy dev thứ tự chạy khác nên không lộ. Sửa 5 test xóa thẳng `skills` (ScreeningCompare, Matching, MatchSimulation, Recommendation, CvRewrite): xóa `skill_relations` + `skill_aliases` trước. `./mvnw test` 391 qua cả thứ tự mặc định lẫn `-Dsurefire.runOrder=reversealphabetical`.
- README: trọng tâm "tuyển dụng với sàng lọc CV bằng AI", kênh tìm việc ghi "đang phát triển thêm"; bỏ link mọi file `.md` trong `docs/` (bạn không muốn đưa lên GitHub chính); bỏ "Hướng phát triển", thêm "Tóm lại" + dòng tác giả.

### 2026-11-29: README + sơ đồ Excalidraw (G71, G72, F9)
- Sơ đồ `docs/diagrams/architecture.excalidraw`, `pipeline.excalidraw` theo phong cách 2 ảnh mẫu bạn đưa (Excalifont, viền đậm, nền pastel, icon trái, làn nét đứt); logo Simple Icons + icon Lucide tải từ CDN, nhúng trong file; cỡ chữ tăng 2, đã soát không tràn thẻ.
- `README.md`: giới thiệu, ảnh demo, tính năng theo vai trò, kiến trúc + pipeline (ảnh sơ đồ), chống hallucination, công thức điểm (đối chiếu `ScoringEngine`), số liệu (`experiment.md`), công nghệ, hướng dẫn chạy (`.env`, Redis, MySQL, demo, Gmail, Google), kiểm thử, cấu trúc, hướng phát triển. F9: mount `init.sql` đã bỏ từ trước, nay có README.
- Ảnh: bạn cho phép chạy script chụp (Edge headless, tài khoản demo, localhost): 4 ảnh `docs/images/{match-result,jobs,screening,pipeline-board}.png`; 2 sơ đồ xuất PNG bằng thư viện Excalidraw thật (`docs/diagrams/{architecture,pipeline}.png`). Sửa thêm: "↔" hiện thành emoji → "–", giãn khoảng cách thẻ cho mũi tên rõ. Phiên lọc demo "Đợt lọc mẫu – Java Backend" chưa có trong DB local nên chụp phiên có 3 ứng viên. Ảnh mẫu `pipline.png`, `dia.png` (dự án Vision QC) không commit.

### 2026-11-29: G145, G146 = N40 gửi email cho ứng viên (thủ công)
- Thời gian: ước lượng ~70 phút / thực tế ~30 phút
- G145 (BE): V28 `candidate_emails` (thẻ, người gửi, người nhận, tiêu đề; không lưu nội dung). `POST /api/jds/applications/{id}/emails` {to, subject, body} (chủ tin / ADMIN; rate limit 30 / giờ), `GET .../emails` lịch sử. Gửi đồng bộ từ Gmail hệ thống, **Reply-To = email nhà tuyển dụng**; gửi lỗi → `EMAIL_SEND_FAILED` (502), không ghi lịch sử; chưa cấu hình SMTP → `FEATURE_DISABLED`.
- G146 (FE): mục "Email" trong ngăn kéo thẻ (`EmailSection`): người nhận điền sẵn (email tài khoản, hoặc email AI đọc trong CV kèm nhắc kiểm tra), tiêu đề mặc định "vị trí – công ty", chọn mẫu tin nhắn (picker nay nhận mọi loại mẫu khi không truyền `kind`), báo đã gửi / lỗi tại chỗ, danh sách email đã gửi. Ẩn khi máy chủ chưa có SMTP.
- Test: `CandidateEmailServiceTest` (gửi cho CV tự tải lên, Reply-To đúng, có lịch sử; recruiter khác bị chặn; gửi lỗi không ghi). `./mvnw test` 391 qua (V28 chạy trên MySQL 8.4). FE `npm run build` OK, `oxlint` 0.
- Bạn đã thử gửi thật qua Gmail từ giao diện: OK (2026-11-29).

### 2026-11-29: làm đẹp thẻ việc làm + văn bản JD gốc, sửa "null" ở địa điểm (bạn gửi ảnh)
- Thẻ tin (trang Việc làm, Tin tuyển dụng): thông tin gom thành một hàng chip (địa điểm, lương nổi bật màu brand, kinh nghiệm "Từ 3 năm", cấp bậc, hình thức, loại hình, học vấn tiếng Việt "Đại học" thay cho "BACHELOR", hạn nộp; hết hạn thì chip đỏ), dòng "Đăng ngày …" dưới tên công ty. Hàng nút dưới thẻ chia hai nhóm trái / phải (`justify-between`), xuống dòng thì thẳng hàng thay vì lệch.
- Tab "Văn bản JD gốc": `JdTextView` + `parseJdText` tách tiêu đề mục / gạch đầu dòng / đoạn văn (chữ giữ nguyên), trình bày giống tab Yêu cầu & Kỹ năng thay vì khối chữ thô. Đã thử hàm tách bằng node với JD mẫu (tiêu đề, danh sách, đoạn, tiêu đề viết hoa).
- "null" ở địa điểm: LLM trả chuỗi "null". Backend `StructuredDataValidator.placeholderToNull` (null / N/A / none / unknown → null, có test); FE `realText` lọc cho dữ liệu đã lưu trước đó.
- Kiểm tra: `StructuredDataValidatorTest` 8 qua; FE `tsc` sạch, `oxlint` 0, `vite build` OK. Chưa xem bằng mắt trên trình duyệt.

### 2026-11-29: sửa lỗi recruiter khác thấy số ứng viên + nút quản lý tin không phải của mình (bạn báo)
- Trang Việc làm: nút "Xem ứng viên (N)" và "Đóng / Mở tuyển" chỉ hiện với chủ tin hoặc ADMIN. Backend vốn đã chặn các thao tác này (danh sách ứng viên, đóng tin, đổi trạng thái), nhưng `JdResponse.applicationsCount` trả cho mọi người: nay chỉ chủ tin / ADMIN nhận số, người khác nhận null. Ô "Ứng viên" ở đầu trang Việc làm của recruiter giờ chỉ cộng tin của chính họ.
- Test: `PipelineBoardTest.applicationsCount_OnlyForJobOwner`. `./mvnw test` 388 qua. FE `npm run build` OK, `oxlint` 0.

### 2026-11-29: G73 bổ sung: đo qua API thật (bạn đồng ý dùng ~10 lượt Gemini)
- Script Python gọi API backend đang chạy: 5 CV DOCX (bộ A1) tải lên liền nhau → READY trung vị 138 s (lô 5 CV 146 s, xử lý song song; gần hết là lời gọi Gemini bóc tách, trung bình 92 s, 0 lần thử lại); so khớp lần đầu trung vị 7,1 s, lặp lại 88 ms (cache); cache vector JD 4/5 lần trúng. Ghi vào `docs/experiment.md` mục 4 + câu gợi ý CV.
- Dọn: đã xóa 5 CV đo; tài khoản tạm `metrics_1795937825@example.com` còn trong DB local (chưa có API xóa tài khoản).
- Lần chạy đầu của script hiểu nhầm mã 202 của upload là lỗi, nên dùng lại 5 CV đã tải (không tải lại) và tính thời gian xử lý từ createdAt / updatedAt của CV.

### 2026-11-29: dọn improvements.md + N19 + G68 + G73
- Thời gian: ước lượng ~175 phút / thực tế ~60 phút
- Dọn `improvements.md`: các dòng gạch đầu dòng bị chèn lặp ~27 nghìn lần (lỗi chỉnh sửa cũ); giữ lần xuất hiện đầu của mỗi dòng: 27.496 → 466 dòng, so với bản trong git không mất dòng nội dung nào.
- N19: V27 `cv_link_requests`. Khi recruiter đưa CV tự tải lên vào bảng (thẻ không gắn tài khoản) mà email trong CV trùng một tài khoản CANDIDATE thì tạo yêu cầu + thông báo `CV_LINK_REQUESTED` cho ứng viên (recruiter không biết email đó có tài khoản hay không). `GET /api/jds/link-requests`, `POST /api/jds/link-requests/{id}/respond?accept=`: đồng ý thì thẻ gắn vào tài khoản (ứng viên thấy đơn, nhận thông báo mời như F25, tự trả lời offer); ứng viên đã có hồ sơ cho tin đó thì không gắn. FE: thẻ "CV này có phải của bạn?" ở đầu trang Đơn ứng tuyển, câu thông báo trên chuông.
- G68: `docs/manual-test-checklist.md` (chuẩn bị tài khoản / token / file giả bằng PowerShell; xác thực, phân quyền theo vai trò, theo chủ sở hữu, file giả mạo, giới hạn tần suất; đường dẫn API đã đối chiếu với code).
- G73: `ScoringMetricsRunner` (chỉ chạy khi `-Dmetrics=true`): 300 cặp CV–JD demo, công thức ~78 µs / cặp, kèm đọc DB ~5.7 ms / cặp. `docs/experiment.md` gom số A1, tốc độ chấm, số test (387), phần chưa đo được (thời gian Gemini, cache: cần app thật, xem `/actuator/metrics/screenly.ai.call`) và câu gợi ý ghi CV.
- Test: `PipelineBoardTest.uploadedCvWithCandidateEmail_LinksOnlyAfterCandidateAccepts`, `.cvLinkDeclined_CardStaysUnlinked`. `./mvnw test` 387 qua (Docker bật, Skipped 0: V26, V27 chạy trên MySQL 8.4). FE `npm run build` OK, `oxlint` 0.
- Lưu ý: `./mvnw clean` (chạy trong phiên này để sửa lỗi class cũ) đã xóa `target/eval/cache` của A1; kết quả AI vẫn còn bản ở `db/seed/demo/parsed`, nhưng chạy lại `AiEvaluationRunner` sẽ gọi Gemini lại từ đầu. Bên recruiter chưa thấy trạng thái "đang chờ ứng viên xác nhận" trên thẻ. Coverage chưa đo (chưa có JaCoCo).

### 2026-11-29: G86–G89 = N7 quên mật khẩu + đăng nhập Google
- Thời gian: ước lượng ~150 phút / thực tế ~50 phút
- Thư viện mới (bạn bảo làm N7, đã báo trước): `spring-boot-starter-mail` (SMTP), `spring-security-oauth2-jose` (kiểm tra chữ ký Google ID token bằng JWK của Google, không tự viết).
- N7a: V26 `password_reset_tokens` (chỉ lưu SHA-256, 30 phút, dùng một lần) + `users.google_sub`. `POST /api/auth/forgot-password` (trả lời giống nhau dù email có tài khoản hay không; gửi email ở luồng nền nên thời gian trả lời cũng không lộ; xin link mới thì link cũ hết hiệu lực; rate limit 5 / 15 phút), `POST /api/auth/reset-password` (đặt mật khẩu mới, đăng xuất mọi phiên). `GET /api/auth/options` cho FE biết chức năng nào bật. `MAIL_USERNAME` trống thì trả lỗi `FEATURE_DISABLED` (503). Tắt health check mail để `/actuator/health` không thử kết nối SMTP.
- N7c: `POST /api/auth/google` (`GoogleTokenVerifier`: chữ ký, iss, aud = `GOOGLE_CLIENT_ID`, hạn, email đã xác minh). Đã liên kết thì đăng nhập; email trùng tài khoản có sẵn thì liên kết; chưa có thì tạo tài khoản (CANDIDATE / RECRUITER theo trang Đăng ký, không bao giờ ADMIN; mật khẩu ngẫu nhiên, đặt sau bằng Quên mật khẩu).
- FE: link "Quên mật khẩu?" ở Đăng nhập, trang `/forgot-password` và `/reset-password?token=`; `GoogleSignInButton` (Google Identity Services, tải script khi cần, ẩn khi máy chủ chưa có client ID) ở Đăng nhập và Đăng ký (theo vai trò đang chọn). `apiClient` không thử refresh khi `/auth/google` trả 401.
- Test: `PasswordResetAndGoogleLoginTest` (token trong email dùng được một lần, chỉ lưu bản băm; email không có tài khoản không gửi gì; token hết hạn / bịa bị từ chối; Google tạo tài khoản, liên kết email có sẵn, chặn ADMIN). `./mvnw test` 385 qua, Skipped 5 (Docker tắt: **V26 chưa chạy trên MySQL**). FE `npm run build` OK, `oxlint` 0.
- Còn lại / lưu ý: chưa thử với Gmail SMTP và Google thật. `GoogleTokenVerifier` (kiểm tra token thật) chỉ được mock trong test. Google Client ID cần thêm `http://localhost:5173` vào Authorized JavaScript origins. Sổ: tick luôn G95, G96 (ảnh đại diện, làm từ 2026-11-18 nhưng bảng nhóm chưa tick).

### 2026-11-28: G142–G144 = N38 mẫu tin nhắn + N39 lưu việc làm + T1 test nhập CV công khai
- Thời gian: ước lượng ~90 phút / thực tế ~55 phút
- T1: `ScreeningImportAccessTest.importsOpenToRecruitersResume_onlyWhenReady` (CV công khai READY nhập được, CV công khai đang xử lý bị từ chối).
- N39: V24 `saved_jobs` (user + tin, duy nhất, xóa theo tin / tài khoản). `GET /api/jds/saved` (mới lưu trước, gồm cả tin đã đóng / hết hạn), `PUT` / `DELETE /api/jds/{id}/saved` (lưu phải xem được tin; lưu lại không lỗi). Xóa tin thì xóa luôn dòng đã lưu. FE trang Việc làm (ứng viên): nút "Lưu tin" (`aria-pressed`, đổi biểu tượng) trên thẻ, tab "Việc đã lưu" (lấy từ API riêng nên tin đã đóng vẫn hiện, kèm nhãn Đã đóng / Hết hạn nhận hồ sơ, nút ứng tuyển tắt).
- N38: V25 `message_templates` (chủ mẫu, loại INTERVIEW / OFFER / REJECTION, tên, nội dung; tối đa 50 mẫu / người) + `job_applications.rejection_message`. API `/api/message-templates` (GET, POST, PUT, DELETE; RECRUITER / ADMIN, chỉ chủ mẫu). Chuyển sang Đã loại nhận thêm `message` (lời nhắn cho ứng viên, rời Đã loại thì xóa); `JobApplicationResponse.rejectionMessage`. FE: mục Cài đặt → "Mẫu tin nhắn" (thêm / sửa / xóa có xác nhận, giải thích chỗ điền), `MessageTemplatePicker` (mẫu có sẵn theo ngôn ngữ + mẫu đã lưu) ở form lịch phỏng vấn, gửi offer và phần loại trong ngăn kéo thẻ (lời nhắn khi loại chỉ hiện với thẻ có tài khoản ứng viên). Chọn mẫu thì điền `{ten}`, `{vi_tri}`, `{cong_ty}` (thiếu giá trị thì giữ nguyên chỗ điền), vẫn sửa được trước khi gửi. Ứng viên thấy "Lời nhắn từ nhà tuyển dụng" ở trang Đơn ứng tuyển.
- Test: `PipelineBoardTest.savedJobs_IdempotentAndKeepClosedJobs`, `.messageTemplates_OwnerOnly`, `.rejectionMessage_ShownWhileRejected_ClearedWhenMovedBack`. `./mvnw test` 382 qua (Skipped 0: V24, V25 chạy trên MySQL 8.4). FE `npm run build` OK, `oxlint` 0.
- Còn lại / lưu ý: lời nhắn khi loại chưa đi kèm trong thông báo chuông (chỉ hiện ở trang Đơn ứng tuyển). Loại hàng loạt khi đóng tin (N32) không có lời nhắn. `fillTemplate` chưa có test (FE chưa có bộ test).

### 2026-11-28: G136–G138 = N36 form tạo / sửa tin tuyển dụng đầy đủ
- Thời gian: ước lượng ~135 phút / thực tế ~60 phút
- G136 (BE): V23 thêm 8 cột vào `job_descriptions` (`company_name`, `location`, `work_mode`, `employment_type`, `job_level`, `salary_min`, `salary_max`, `application_deadline`); enum `WorkMode`, `EmploymentType`, `JobLevel`; DTO `JdPostingDetails` (kèm `headcount`) dùng cho tạo tin (`JdCreateRequest.posting`), sửa tin (`PUT /api/jds/{id}`, `JdUpdateRequest` tiêu đề + thông tin, nội dung JD giữ nguyên nên không gọi AI) và response (`posting`, `expired`). Kiểm tra: từng ô (`@Valid`), lương từ ≤ lương đến, hạn nộp mới không ở quá khứ (giữ nguyên hạn cũ đã qua thì vẫn sửa được), 1–999 người; `/submit` kiểm tra ngay chứ không đợi luồng nền. Quá hạn (giờ VN, tính cả ngày hạn) thì `applyToJob` chặn. `companyName` hiển thị = công ty điền cho tin, không có thì lấy hồ sơ recruiter. Gợi ý việc làm bỏ tin hết hạn, dòng phụ "công ty · địa điểm".
- G137 (FE): `JobPostingFields` (công ty, địa điểm, hình thức, loại hình, cấp bậc, số lượng, lương từ / đến, hạn nộp) trong hộp tạo tin (tab dán JD; JD mẫu dùng lại bản có sẵn nên không có) và `EditJobDialog` (nút "Sửa thông tin" trên thẻ tin). AI gợi ý: khi ô địa điểm / hình thức còn trống mà AI đọc được trong JD thì hiện "AI thấy trong JD: … [Dùng]"; tạo tin xong mà có gợi ý thì mở luôn hộp sửa.
- G138 (FE): `JobPostingMeta` (địa điểm, hình thức, lương hoặc "Thỏa thuận", cấp bậc, loại hình, hạn nộp) trên thẻ ở trang Việc làm và Tin tuyển dụng; chi tiết tin thêm ô lương, cấp bậc, loại hình, hạn nộp; nhãn "Hết hạn nhận hồ sơ" và nút ứng tuyển bị tắt. Bộ lọc Việc làm: địa điểm (chữ), hình thức, lương tối thiểu (tin "Thỏa thuận" bị loại khi đặt mức lương); lọc ở trình duyệt vì danh sách đã tải đủ.
- Test: `PipelineBoardTest.updatePosting_ValidatesAndFallsBackToProfileCompany`, `.expiredPosting_BlocksApply_ButStaysEditable`. `./mvnw test` 378 qua (Skipped 0: V23 chạy trên MySQL 8.4). FE `npm run build` OK, `oxlint` 0.
- Còn lại / lưu ý: chưa có test cho việc gợi ý việc làm bỏ tin hết hạn. Hình thức làm việc của tin cũ (chỉ có chữ AI đọc) được đoán bằng từ khóa khi lọc. `improvements.md` có nhiều dòng N32–N35 bị lặp (file ~27 nghìn dòng), chưa dọn.

### 2026-11-28: gọn bảng Tuyển dụng (ẩn Đã loại mặc định) + nhắc điền tên công ty- `PipelineBoard` nhận `showHired` / `showRejected`; trang Tuyển dụng có ô "Hiện đã tuyển (n)" (mặc định bật: ít người, là chỗ thả để ghi nhận tuyển) và "Hiện đã loại (n)" (mặc định tắt). Tab trên mobile cũng ẩn theo. Người đã loại vẫn có trong báo cáo và tìm được khi bật ô.- Trang Tin tuyển dụng: recruiter chưa có tên công ty trong hồ sơ thì hiện nhắc kèm link tới Cài đặt (N29).- Kiểm tra: FE `tsc` sạch, `oxlint` 0, `vite build` OK (không đổi backend).
### 2026-11-28: N34 số lượng cần tuyển + N30C đợt lọc trên trang Tuyển dụng + N35 nộp lại sau khi rút đơn- Thời gian: ước lượng ~115 phút / thực tế ~50 phút- N34: V22 `job_descriptions.headcount`; `PUT /api/jds/{id}/headcount?count=` (1–999, bỏ trống = không đặt, chủ tin); `JdResponse.headcount`. FE `JobHiringPanel` trên trang Tuyển dụng: "Đã tuyển x/N", đặt / sửa / bỏ số cần tuyển; đủ thì banner "Đã tuyển đủ… Đóng tin này?" mở `CloseJobDialog` (N32).- N30C: cùng panel, mục thu gọn "Đợt lọc của tin này (n)": tên đợt (mở trang phiên), số CV, số đã shortlist; link "Lọc CV mới cho tin này" (`/screenings/new?jdId=`).- N35: `applyToJob`: đơn trước của ứng viên ở trạng thái Đã loại lý do WITHDRAWN thì dùng lại thẻ (đổi CV, ghi chú, transition về APPLIED, tạo lại Fit Report); đơn khác vẫn báo "đã nộp". `hasApplied` bỏ qua đơn đã tự rút (nút Ứng tuyển hiện lại). Câu xác nhận rút đơn: "Sau này bạn vẫn có thể ứng tuyển lại (khi tin còn mở)".- Test: `PipelineBoardTest.headcount_ValidatedAndClearable`, `OfferServiceTest.candidateCanReapplyAfterWithdrawing`. `./mvnw test` 376 qua (Skipped 0: V22 chạy trên MySQL 8.4). FE `tsc` sạch, `oxlint` 0, `vite build` OK.
### 2026-11-28: N32 đóng tin đúng cách + N33 bảng Tuyển dụng là nơi quyết định duy nhất- Thời gian: ước lượng ~90 phút / thực tế ~50 phút- N32: `RejectionReason.JOB_CLOSED`. `GET /api/jds/{id}/close-preview` (người còn trong quy trình, offer đang chờ, lịch phỏng vấn sắp tới, đã tuyển) và `POST /api/jds/{id}/close?rejectRemaining=` (loại người còn lại qua `transition`: ghi lịch sử, rút offer đang chờ, báo ứng viên; rồi đóng tin). `requireOpenJob` chặn chuyển bước / thêm người / đặt lịch / gửi offer trên tin đã đóng. FE: `CloseJobDialog` thay nút Đóng tin ở trang Tin tuyển dụng và Việc làm (mở lại vẫn một bấm); trang Tuyển dụng ẩn tin đã đóng khỏi danh sách chọn (ô "Hiện tin đã đóng"), tin đã đóng hiện banner, bảng chỉ xem (không kéo-thả, ẩn "Chuyển sang…", tắt Thêm ứng viên / Ứng viên gợi ý).- N33: `updateItemDecision` chặn đổi quyết định khi CV đã có thẻ trên bảng của tin (ghi chú vẫn sửa được); bảng xếp hạng thay nút Shortlist / Loại bằng "Quyết định trên bảng" cho người đã vào bảng (cột bên cạnh đã có link bước trên bảng). Phía ứng viên: "Nhận offer" → "Có offer".- Test: `OfferServiceTest.closeJob_...` (loại người còn lại, lý do JOB_CLOSED, offer rút, có thông báo, bảng chỉ xem), `ScreeningToPipelineTest.decisionLockedOnceOnBoard`. `./mvnw test` 374 qua (Skipped 0). FE `tsc` sạch, `oxlint` 0, `vite build` OK.
### 2026-11-28: phiên lọc mẫu trong dữ liệu demo + sửa lệch hàng lọc của bảng xếp hạng- `DemoDataSeeder`: phần chính vẫn chỉ chạy một lần; thêm bước riêng `ensureDemoScreening` chạy mỗi lần với profile demo (đã có phiên cùng tên thì bỏ qua): phiên "Đợt lọc mẫu – Java Backend" (COMPLETED) cho tin Java gồm các CV READY của recruiter demo chưa có trong bảng, kèm kết quả so khớp (engine, không gọi Gemini). DB đã nạp demo trước đó chỉ cần chạy lại backend với profile `demo`.- `CandidateRankingTable`: hàng lọc canh mép trên (`md:items-start`) để dòng gợi ý dưới ô tìm kiếm không đẩy 2 ô chọn lệch xuống (bạn gửi ảnh).- Test: `DemoDataSeederTest` thêm kiểm tra có đúng 1 phiên lọc mẫu có CV, chạy lại không tạo thêm. FE `tsc` sạch, `oxlint` 0.
### 2026-11-27: N30 (A + B) nối Lọc hồ sơ với Tuyển dụng + N31 Ứng viên gợi ý → Lọc hồ sơ- Thời gian: ước lượng ~140 phút / thực tế ~50 phút- N30A: `ScreeningServiceImpl.updateItemDecision`: vừa chuyển sang SHORTLISTED (trước đó chưa) và phiên không ẩn danh → `addResumes(jd, resume, SCREENING, SHORTLISTED)` (đã có trong bảng thì bỏ qua; ứng viên có tài khoản nhận thông báo mời như F25). Bỏ Shortlist không rút thẻ.- N30B: `POST /api/screenings/{id}/top-to-pipeline?count=` (1–50): người có điểm, chưa bị loại, điểm cao nhất → Shortlist (ghi audit) → `moveToPipeline`. FE: `ScreeningNextStepCard` hiện khi phiên COMPLETED / PARTIAL: chọn 3 / 5 / 10, "Đưa N người điểm cao nhất vào bảng" (phiên ẩn danh bấm lần hai để xác nhận), link "Mở bảng Tuyển dụng" (`/pipeline?jd=`).- N31: `importResumesFromTalentPool` nhận thêm CV công khai READY. FE `CandidateRecommendationsCard`: ô chọn "Đợt lọc" (các phiên của tin này hoặc "Đợt lọc mới cho tin này"), nút chính "Đưa vào lọc hồ sơ" (tạo phiên mới nếu cần, rồi nhập CV; sau đó hiện link "Mở đợt lọc"), giữ nút "Mời ứng tuyển / Đưa vào tuyển dụng". Ghi chú: mỗi CV đưa vào lọc tốn một lượt AI; ứng viên chưa được báo.- Test: `ScreeningToPipelineTest.shortlistingAddsToBoard_ExceptInBlindMode`, `.topScorersGoToBoard`. `./mvnw test` 372 qua (Skipped 0). FE `tsc` sạch, `oxlint` 0, `vite build` OK. Chưa có test riêng cho việc nhập CV công khai vào phiên lọc.
### 2026-11-27: N28b recruiter xem toàn bộ CV công khai- Bạn thấy chỉ có tech stack thì không đánh giá được. `getResumeAndCheckViewPermission` cho RECRUITER xem CV có `openToRecruiters` + READY (bản phân tích và file gốc). FE: nút "Xem CV" trong Ứng viên gợi ý (dùng `ResumePdfPreviewModal`). Câu giải thích ở công tắc công khai sửa lại cho đúng: nhà tuyển dụng xem được toàn bộ CV, kể cả thông tin liên hệ.- Test: `RecommendationServiceTest` thêm kiểm tra xem được CV công khai, không xem được CV riêng tư. `./mvnw test` đủ bộ qua.
### 2026-11-27: G134, G135 = N28 công khai CV cho nhà tuyển dụng + N29 tên công ty trên tin- Thời gian: ước lượng ~90 phút / thực tế ~45 phút- N28 (phương án A): V21 `resumes.open_to_recruiters` (mặc định false). `PATCH /api/resumes/{id}/open-to-recruiters?open=` (chủ CV; chỉ bật khi READY). Gợi ý ứng viên lấy thêm tối đa 200 CV công khai (bỏ CV của chính recruiter), đánh dấu `openProfile`; chỉ trả tên, skill, điểm. `addResumes` cho phép CV công khai READY (= "Mời ứng tuyển"; F25 gắn tài khoản + thông báo mời), sau đó CV vào Kho của recruiter như ứng viên đã liên hệ. FE: công tắc "Công khai cho nhà tuyển dụng" (checkbox gốc + giải thích) trên thẻ CV ở trang CV của tôi; nhãn "CV công khai" và nút "Mời ứng tuyển" trong Ứng viên gợi ý.- N29: `JdResponse.companyName` từ `users.company` của người đăng; FE hiện dưới tên tin ở trang Việc làm (chưa có thì "Chưa cập nhật tên công ty"), trong tiêu đề chi tiết tin, và dưới tên tin trong gợi ý việc làm (`RecommendationResponse.subtitle`).- Demo: recruiter demo có công ty "Screenly Demo JSC"; CV của ứng viên demo được công khai.- Test: `RecommendationServiceTest.openCvsAppearForAnyRecruiter_...` (CV công khai hiện, CV riêng tư không; mời được; tên công ty). Sửa test chập chờn có sẵn `ScreeningToPipelineTest` (thứ tự theo createdAt trùng mili giây → so không theo thứ tự). `./mvnw test` 370 qua (Docker bật, Skipped 0: V19–V21 chạy trên MySQL 8.4). FE `tsc` sạch, `oxlint` 0, `vite build` OK.- Chưa làm: nhắc recruiter điền tên công ty khi đăng tin.
### 2026-11-27: G132, G133 = N27 dữ liệu demo sẵn- Thời gian: ước lượng ~90 phút / thực tế ~40 phút- Đã làm: `demo/DemoDataSeeder` (`@Profile("demo")`, `ApplicationRunner`; đã có `demo.recruiter@screenly.dev` thì bỏ qua). Dữ liệu `src/main/resources/db/seed/demo`: 30 CV + 10 JD của A1 và kết quả AI đã phân tích sẵn (`parsed/`, từ lần chạy A1 trên gemini-3.5-flash), nên **không gọi Gemini**. Nạp: 2 tài khoản (recruiter, ứng viên; mật khẩu `Demo@123456`), 30 CV READY (file .txt lưu qua `FileStorage`, skill chuẩn hóa), 10 tin đang mở (skill từ đáp án), 10 kết quả so khớp của CV ứng viên (engine, không semantic, lời giải thích dạng mẫu), pipeline qua service thật: tin Java (ứng viên demo tự nộp → Phỏng vấn → offer đang chờ; 1 người có lịch phỏng vấn + phiếu đánh giá; Vào vòng trong; Đã loại; Đang xem xét), tin React (Đã tuyển, lịch phỏng vấn tại văn phòng), tin Data Engineer (Phỏng vấn + phiếu "Rất nên tuyển").- Chạy: `cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo` (Windows: `mvnw.cmd ... "-Dspring-boot.run.profiles=demo"`). Dùng DB local hiện tại (thêm vào, không xóa gì).- Giới hạn: không đánh index vector nên điểm demo không có phần semantic; ứng viên bấm "So khớp mới" vẫn gọi Gemini. Seeder dùng thẳng repository nhiều module (công cụ dev, ghi chú trong code).- Test: `DemoDataSeederTest` (profile test + demo: đủ tài khoản, ≥30 CV, ≥10 tin, ≥10 kết quả so khớp, thẻ ở đủ 6 trạng thái, 1 offer; chạy lại không nhân đôi). `./mvnw test` 369 qua (Docker tắt: V19, V20 chưa chạy trên MySQL).
### 2026-11-27: G130, G131 = N26 gợi ý việc làm + ứng viên gợi ý- Thời gian: ước lượng ~90 phút / thực tế ~40 phút- Đã làm: `RecommendationService` (matching): `GET /api/matches/recommend/jobs?resumeId` (chủ CV; tin đang mở, bỏ tin của chính chủ CV) và `GET /api/matches/recommend/candidates?jdId` (chủ tin; tối đa 200 CV READY trong Kho, bỏ người đã có trong bảng); chấm bằng `MatchScoringInputLoader` + `ScoringEngine` không semantic, trả top N (tối đa 20) kèm 5 skill có / thiếu. Thêm `ResumeLookupService.talentPool`, `JdLookupService.findOpen`. FE: `JobRecommendationsCard` (trang Việc làm, ứng viên; chọn CV nếu có nhiều), `CandidateRecommendationsCard` (nút "Ứng viên gợi ý" trang Tuyển dụng, "Đưa vào tuyển dụng" dùng API thêm từ Kho), `RecommendationList` dùng chung.- Test: `RecommendationServiceTest` (xếp tin theo độ khớp; xếp Kho, bỏ người đã có trong bảng, ứng viên bị chặn). FE `tsc` sạch, `oxlint` 0, `vite build` OK.
### 2026-11-27: G126–G129 = N24 báo cáo tuyển dụng + N25 phiếu đánh giá phỏng vấn- Thời gian: ước lượng ~140 phút / thực tế ~65 phút- N24: `GET /api/jds/{id}/report`, tính trong `RecruitmentReportCalculator` (hàm thuần): phễu "tới ít nhất bước này" theo bước xa nhất từng vào (không tính Đã loại), số đang ở mỗi bước, số ngày trung bình ở mỗi bước (chỉ các lần đã rời bước), số ngày tới khi tuyển, nguồn, lý do loại, offer. FE: nút "Báo cáo" trên trang Tuyển dụng mở `RecruitmentReportCard`: 4 ô số liệu, 2 biểu đồ cột một chuỗi (màu token brand, tooltip, bảng ẩn cho trình đọc màn hình), nguồn / lý do loại / offer dạng chữ.- N25: V20 thêm 8 cột `feedback_*` vào `job_applications`; `PUT /api/jds/applications/{id}/interview-feedback` (chủ tin; không đổi bước, không thông báo); `interviewFeedback` chỉ có ở góc nhìn recruiter. FE: phần "Phiếu đánh giá phỏng vấn" trong ngăn kéo thẻ (4 tiêu chí 1–5, đề xuất, nhận xét), dòng "4.0/5 · Nên tuyển" trên thẻ.- Test: `RecruitmentReportCalculatorTest` (phễu, thời gian, nguồn, lý do, offer, tin rỗng), `OfferServiceTest.interviewFeedback_...` (lưu, ứng viên không thấy, ứng viên không sửa được). `./mvnw test` 366 qua (Docker tắt: **V19, V20 chưa chạy trên MySQL**). FE `tsc` sạch, `oxlint` 0, `vite build` OK.
### 2026-11-27: N22 báo rõ khi AI hết lượt + N23 lưu kết quả AI- Thời gian: ước lượng ~60 phút / thực tế ~35 phút- Đã làm: `LlmRetryExecutor.isDailyQuotaExhausted` (429 + "PerDay" / "per day" trong chuỗi nguyên nhân) → ném `AI_QUOTA_EXHAUSTED` ngay (429 theo phút vẫn thử lại). Tác vụ phân tích CV lỗi vì hết lượt sẽ ghi đúng câu này. `CvRewriteServiceImpl` ném lại lỗi hết lượt thay vì trả "không có gợi ý"; lưu kết quả vào `match_results.rewrite_suggestions` (V19) khi AI trả lời được, lần sau trả bản lưu (`saved=true`), `?refresh=true` mới gọi lại. `JdUrlImportServiceImpl` nhớ kết quả theo link 24 giờ (`common/utils/RecentCache`, RAM, 200 mục). FE: `apiClient` hiện toast "AI đã hết lượt…" (một lần, id cố định) cho mã 1026; thẻ viết lại CV hiện câu lỗi thật từ backend và ghi chú "đang hiện gợi ý đã lưu"; nút đầu lấy bản lưu, "Thử lại" tạo mới.- Test: `LlmRetryExecutorTest.dailyQuota429_FailsFastWithQuotaError`, `CvRewriteServiceTest.storedRewriteIsReused_...`. `./mvnw test` 363 qua (Docker tắt: **V19 chưa chạy trên MySQL**). FE `tsc` sạch, `oxlint` 0, `vite build` OK.
### 2026-11-27: sửa 2 lỗi A1 tìm ra (học vấn CV tiếng Việt, alias skill) → đo lại- Đã làm: `StructuredDataValidator.normalizeEducationLevel` so trên chữ bỏ dấu, nhận "Cử nhân" / "Kỹ sư" / "Đại học" (BACHELOR), "Thạc sĩ", "Tiến sĩ", "Cao đẳng", "THPT"; xét THPT trước nên "High school diploma" không còn bị nhận thành COLLEGE. V18 thêm alias (airflow, apache-airflow, llm, llms, rag, retrieval augmented generation, firebase, google firebase, kafka streams), tra skill theo tên chuẩn, `INSERT IGNORE` để không lỗi nếu ADMIN đã thêm alias trùng. Bộ đánh giá seed thêm V18.- Đo lại từ cache (không gọi Gemini): skill precision / recall / F1 **0.946 / 1.000 / 0.972** (trước 0.920 / 0.977 / 0.948), học vấn **30/30** (trước 19/30), Spearman **0.539** (trước 0.515), năm MAE 0.- Test: `StructuredDataValidatorTest.normalizesVietnameseEducationLevels`; `./mvnw test` 361 test qua (V1–V18 trên MySQL 8.4). Lưu ý: CV đã phân tích trước đây vẫn giữ học vấn cũ (null); tải lại / phân tích lại CV thì mới cập nhật.
### 2026-11-27: A1 kết quả đánh giá AI (gemini-3.5-flash, 30 CV tự tạo, JD skill lấy từ đáp án, bỏ semantic và đo ổn định)| Chỉ số | Giá trị || --- | --- || Skill precision / recall / F1 | 0.920 / 0.977 / 0.948 || Năm kinh nghiệm MAE | 0.00 (30/30 trong ±0.5) || Học vấn đúng | 19/30 || Spearman xếp hạng (trung bình 10 JD) | 0.515 (người phù hợp nhất đứng đầu ở 9/10 JD) |- Chạy 2 lượt vì key miễn phí chỉ 20 lần gọi / ngày / model (14 CV sáng, 16 CV sau 15:00). Bạn chọn bỏ đo ổn định (`-Deval.stabilityCvs`, mặc định 0) và lấy skill JD từ đáp án (`-Deval.parseJd`, mặc định false) để vừa hạn mức. Báo cáo đầy đủ: `backend/target/eval/report.md`.- Phát hiện: (1) **lỗi học vấn CV tiếng Việt**: cả 10 CV tiếng Việt ra null ("Cử nhân", "Cao đẳng", "Thạc sĩ" không được nhận), CV THPT bị nhận thành COLLEGE; (2) phần lớn "thiếu / thừa" skill là do từ điển thiếu alias (airflow, llms, rag, firebase), AI đọc đúng; Excel / Power BI thừa vì đáp án không liệt kê; (3) Spearman thấp một phần vì engine tính tổng năm kinh nghiệm kể cả ngành cũ (người đổi ngành được điểm cao), một phần vì bỏ semantic. Đề xuất sửa (1), (2) trước; (3) đụng công thức điểm.- Giới hạn: dữ liệu và đáp án do Claude tự tạo, sạch hơn CV thật.
### 2026-11-27: N21 thêm bước AI lọc JD lấy từ link + đổi model chat sang gemini-3.5-flash- Đã làm: sau khi lấy chữ trang, `JdUrlImportServiceImpl.clean` gọi LLM (`JD_PAGE_CLEAN_SYSTEM_PROMPT`, trang bọc untrusted) chọn các dòng của tin tuyển dụng chính, chép nguyên văn; service chỉ giữ dòng có thật trong trang (so sau khi gộp khoảng trắng), dòng bịa / sửa chữ bị bỏ; AI lỗi hoặc giữ < 200 ký tự thì trả bản gốc. `ImportedJdResponse.cleaned`; FE báo "AI đã lọc…" hoặc "chưa lọc được, hãy xóa phần thừa". Lý do: chữ thừa (menu, việc làm liên quan) làm AI bóc nhầm skill và kéo lệch điểm semantic.- Model: key Gemini mới liệt kê được `gemini-3.5-flash` (đã thử gọi qua endpoint tương thích OpenAI với json_schema: OK). `.env` `LLM_MODEL=gemini-3.5-flash` (bạn đặt); mặc định trong `application.yml`, `.env.example`, CLAUDE.md đổi theo. `AiEvaluationRunner` đọc `LLM_MODEL` từ `.env` (cấu hình test cố định model giả) và ghi tên model vào báo cáo. Embedding giữ `gemini-embedding-001`.- Test: `JdUrlImportServiceTest.clean_...` (giữ dòng tin chính, bỏ dòng bịa "Kubernetes", giữ quá ít thì trả bản gốc). `./mvnw test` 360 test qua (Docker bật). FE `tsc` sạch, `oxlint` 0, `vite build` OK.- Chưa thử với trang thật / Gemini 3.5 trong app. Mỗi lần "Lấy nội dung" tốn thêm một lần gọi Gemini.
### 2026-11-27: G124, G125 = N21 so khớp bằng link tin tuyển dụng + sửa hướng dẫn bookmarklet- Thời gian: ước lượng ~75 phút / thực tế ~35 phút- Đã làm: `POST /api/jds/fetch-url` (`JdUrlImportService`): kiểm tra link (http/https, cổng mặc định, không user:pass, mọi IP của host phải công khai), tự theo chuyển hướng và kiểm tra lại, giới hạn thời gian / dung lượng / loại nội dung, Tika lấy chữ + tiêu đề, quá ít chữ thì báo tự copy; rate limit 10/phút; không lưu, không log nội dung. FE: hộp thoại So khớp mới (tab dán JD) có ô link + "Lấy nội dung", lỗi hiện ngay dưới ô (lý do từ backend + lời nhắn tự copy). Thẻ bookmarklet chuyển lên đầu trang Kết quả so khớp, thu gọn, có 3 bước, câu nhắc rõ hơn khi bấm nhầm, nút "Sao chép mã" để tự tạo dấu trang.- Test: `JdUrlImportServiceTest` (16 link bị chặn: file / ftp / javascript / localhost / 10.x / 192.168.x / 172.16.x / 169.254.169.254 / 100.64.x / 0.0.0.0 / ::1 / fd00:: / cổng lạ / user:pass; IP công khai qua; lấy chữ + tiêu đề, bỏ script, trang gần rỗng bị từ chối).- Kiểm tra: `./mvnw test` 359 test qua (Docker bật, Skipped 0); `tsc` sạch, `oxlint` 0 cảnh báo, `vite build` OK.- Giới hạn: khe DNS rebinding còn (ghi `shortcut:` trong code); trang chặn bot / cần đăng nhập / chỉ hiện nội dung bằng JavaScript sẽ không lấy được (đã báo người dùng tự copy). Chưa thử với trang thật trên trình duyệt.
### 2026-11-26: G120–G123 = F12b–e dọn phụ thuộc giữa module → F12 xong
- Thời gian: F12 ước lượng ~225 phút (5 nhóm) / thực tế cả 5 nhóm ~45 phút
- Đã làm: mỗi module có một service đọc cho module khác, thay cho việc dùng thẳng repository: `SkillService.findAllById` + `getSkillDictionary` (F12b, guardrail giải thích AI và viết lại CV dùng chung từ điển này), `ResumeLookupService` (F12c: findById, findAllById, findSkillIds, save cho screening tạo CV khi tải lên hàng loạt), `JdLookupService` (F12d: JD, skill của JD, hồ sơ ứng tuyển theo CV), `MatchLookupService` + `ScreeningLookupService` (F12e). Thử lại lô lọc hồ sơ chuyển từ `task` sang `ScreeningService.retryBatch`. Test sửa theo: `MatchExplanationServiceTest` (mock `SkillService`), `ScreeningBatchAsyncProcessorTest` (mock `ResumeLookupService`).
- Còn lại có chủ ý: `common` (cấu hình bảo mật, lấy user đang đăng nhập) vẫn dùng `UserRepository` vì là hạ tầng dùng chung; `task` vẫn gọi `ResumeAsyncListener` của resume (không phải repository). Các service đọc vẫn trả entity, chưa đổi sang DTO.
- Kiểm tra: `./mvnw test` 340 test qua.

### 2026-11-26: G119 = F12a bỏ dùng `UserRepository` ngoài module auth
- Thời gian: ước lượng ~45 phút / thực tế ~10 phút
- Đã làm: thêm `auth/service/UserLookupService` (`findById`, `findAllById`, chỉ đọc); 6 chỗ ở `jd` (pipeline, mapper, JD service), `screening`, `resume`, `audit` dùng service này thay `UserRepository`. Không đổi hành vi. Vẫn trả entity `User` giữa các module (chưa đổi sang DTO để giữ phạm vi nhỏ).
- Kiểm tra: `./mvnw test` 340 test qua.

### 2026-11-26: G117, G118 = N20 lịch phỏng vấn
- Thời gian: ước lượng ~90 phút / thực tế ~45 phút
- Đã làm: V17 thêm 4 cột `interview_*` vào `job_applications`. `PUT /api/jds/applications/{id}/interview` (`ScheduleInterviewRequest`: thời điểm tương lai, hình thức, địa điểm / link, lời nhắn), chỉ chủ tin; thẻ đã tuyển / đã loại bị chặn; chưa ở Phỏng vấn thì chuyển bước với `notifyCandidate=false` và phát `InterviewScheduledEvent` → thông báo `INTERVIEW_SCHEDULED` (một thông báo mỗi lần đặt / đổi lịch). `JobApplicationResponse.interview` (cả hai phía). FE: phần "Phỏng vấn" trong ngăn kéo thẻ (xem / đặt / đổi lịch), ngày phỏng vấn trên thẻ ở cột Phỏng vấn, thẻ "Lịch phỏng vấn của bạn" ở Đơn ứng tuyển, câu thông báo có ngày giờ.
- Test: `OfferServiceTest.scheduleInterview_...` (sang Phỏng vấn, đổi lịch → đúng 2 thông báo lịch và không có thông báo đổi bước, ứng viên thấy lịch, ứng viên không đặt được, thẻ đã loại bị chặn).
- Kiểm tra: `./mvnw test` 340 test qua; **V17 chưa chạy thật trên MySQL** (Docker chưa bật). `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.
- Ghi chú: gặp lỗi `NoClassDefFoundError: Resume` do class test cũ hỏng; xóa `target/test-classes` là hết (không dùng `clean` để giữ cache đánh giá A1).

### 2026-11-26: G10, G11, G12 = A1 bộ dữ liệu chuẩn + bộ chạy đánh giá AI (chưa có số liệu)
- Thời gian: ước lượng ~135 phút / thực tế ~60 phút (chưa tính lần chạy đủ)
- Đã làm: `backend/src/test/resources/eval`: 30 CV + 10 JD **tự tạo** (tiếng Việt / Anh, bố cục 2 cột mô phỏng PDF bị trích sai thứ tự, skill viết sai chính tả, người mới ra trường, người đổi ngành) + `dataset.json` (đáp án: skill theo tên chuẩn trong từ điển, số năm = tổng các khoảng thời gian làm việc, học vấn, mức phù hợp 0–3 của từng CV với từng JD theo rubric cùng nhóm vai trò / đủ năm / nhóm gần). `AiEvaluationRunner` (chỉ chạy với `-Deval=true`, gọi Gemini thật, đọc key từ môi trường hoặc `../.env`): đi đúng pipeline (LLM → `StructuredDataValidator` → `normalizeSkills` → `ScoringEngine`, bỏ phần semantic), đo precision / recall / F1 skill, MAE số năm, đúng học vấn, độ ổn định (5 CV × 3 lần), Spearman thứ hạng theo JD; báo cáo `target/eval/report.md`; kết quả AI lưu đệm ở `target/eval/cache` để chạy tiếp khi hết hạn mức. `EvalMathTest` kiểm phép tính Spearman / Jaccard (chạy trong CI).
- **Lần chạy thật 2026-11-26 dừng giữa chừng: Gemini 429 "exceeded your current quota"** (hạn mức gói miễn phí). Chưa có số liệu. A1 chưa tick.
- Cách chạy tiếp: `cd backend && ./mvnw test -Dtest=AiEvaluationRunner -Deval=true` (không dùng `clean`, sẽ xóa cache); xong thì chép bảng tổng kết trong `target/eval/report.md` vào nhật ký này.
- Giới hạn: dữ liệu tự tạo, đáp án do Claude đặt, "sạch" hơn CV thật; số liệu là mốc tham khảo. R1 phần PDF/DOCX + test tay Swagger chưa làm (G68). Chưa commit.

### 2026-11-26: G78, G79, G80 = N3 trọng số chấm điểm theo từng tin
- Thời gian: ước lượng ~120 phút / thực tế ~55 phút
- Đã làm: V16 thêm 4 cột `weight_*` (phần trăm, NULL = mặc định) vào `job_descriptions`. `PUT /api/jds/{id}/weights` (chủ tin / ADMIN, tổng phải 100, body trống = về mặc định); `JdResponse.weights`. `ScoringEngine.customWeights(jd)` đưa vào `ScoringInput.weights`, engine dùng thay trọng số cấu hình; `formulaVersion(custom)` thêm hậu tố `-w60.20.10.10` (vừa cột VARCHAR(20)), dùng ở `MatchingServiceImpl` cho cả khóa cache lẫn khóa DB, nên đổi trọng số thì lần so khớp sau tự tính lại; điểm cũ giữ nguyên. FE: nút "Trọng số chấm điểm" / "Trọng số riêng" trên từng tin ở trang Tin tuyển dụng, hộp thoại 4 ô phần trăm, hiện tổng, chỉ cho lưu khi đúng 100, nút "Dùng mặc định".
- Test: `ScoringEngineTest` (trọng số riêng đổi điểm 88 → 65 và version `v4-w10.70.10.10`), `PipelineBoardTest` (tổng khác 100 bị từ chối, chỉ chủ tin, về mặc định).
- Kiểm tra: `./mvnw test` 337 test qua; **V16 chưa chạy thật trên MySQL** (integration test bỏ qua vì Docker Desktop chưa bật; lần chạy backend tới Flyway sẽ áp). `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.
- Lưu ý: kết quả lọc hồ sơ đã chấm trước khi đổi trọng số không tự cập nhật. Trọng số mặc định ở FE chép từ cấu hình backend (ghi `shortcut:` trong code). Chưa commit.

### 2026-11-26: G74, G75 = N12 bookmarklet chấm JD trên web khác
- Thời gian: ước lượng ~45 phút (2 nhóm) / thực tế ~25 phút
- Đã làm (chỉ frontend): thẻ "Chấm điểm tin tuyển dụng trên web khác" ở trang Lịch sử so khớp với nút kéo lên thanh dấu trang (href gắn qua ref vì React 19 chặn `javascript:` trong JSX). Bookmarklet lấy đoạn bôi đen (> 80 ký tự) hoặc cả trang, tối đa 15.000 ký tự, mở `/import-jd#jd=...&title=...` ở tab mới. `ImportJdPage` (route công khai) cất JD vào sessionStorage rồi chuyển về `/history`; hộp thoại "So khớp mới" mở sẵn ô dán JD (`initialJd`). Chưa đăng nhập thì qua trang đăng nhập, JD vẫn còn. Phần # không gửi lên máy chủ nào, không cần endpoint / CORS mới (G74 bỏ phần đó).
- Kiểm tra: `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK; tự kiểm (transpile + node): mã bookmarklet đúng cú pháp, gửi / đọc / xóa JD đúng.
- Chưa thử trên trình duyệt thật (kéo bookmark, chạy trên TopCV / LinkedIn). Trang có CSP chặn `window.open` từ bookmarklet thì có thể không chạy (hiếm). Chưa commit.

### 2026-11-26: G76, G77 = N2 gợi ý viết lại CV theo JD
- Thời gian: ước lượng ~90 phút / thực tế ~70 phút
- Đã làm:
  - Backend: `POST /api/matches/{id}/rewrite-suggestions` (`CvRewriteService`), chỉ chủ CV / ADMIN, rate limit 5/phút. Lấy skill khớp / thiếu từ `ScoringEngine` (không embedding, điểm không đổi), tách mô tả kinh nghiệm + dự án thành tối đa 8 dòng, LLM (`CV_REWRITE_SYSTEM_PROMPT`, dòng CV bọc untrusted, giữ ngôn ngữ gốc) trả `index + rewritten`. Guardrail: bỏ bản viết lại sai số dòng / trùng dòng / y hệt câu gốc, nhắc skill trong từ điển mà ứng viên chưa có (kể cả skill thiếu của JD) trừ khi câu gốc đã có, hoặc thêm con số không có trong câu gốc. AI lỗi → danh sách rỗng (không bịa bản dự phòng). Không log nội dung CV. Dùng lại `findHallucinatedSkillInText` + từ điển skill của guardrail giải thích (đổi thành hàm tĩnh dùng chung).
  - Frontend: thẻ "Viết lại CV cho JD này" ở trang kết quả so khớp (chỉ ứng viên), chỉ gọi AI khi bấm; mỗi dòng hiện câu gốc → gợi ý + nút Sao chép; hiện skill JD cần mà CV chưa có kèm câu "chỉ thêm nếu bạn thật sự đã dùng".
- Test: `CvRewriteServiceTest` (giữ bản viết lại trung thực, loại skill thiếu / skill lạ / con số bịa / trùng dòng / sai số dòng; AI lỗi; recruiter bị chặn và không gọi AI).
- Kiểm tra: `./mvnw test` 335 test qua (5 integration test bỏ qua vì Docker Desktop chưa bật, N2 không có migration); `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.
- Chưa thử với Gemini thật. Chưa commit (cùng F28; F27 đã commit local, chưa push).

### 2026-11-25: G116 = F28 mục Đã tuyển / Đã loại gọn lại (bạn chọn phương án A)
- Thời gian: ước lượng ~15 phút / thực tế ~10 phút
- Đã làm: `PipelineBoard.tsx` sắp hai mục thu gọn theo người mới vào bước gần nhất (`stageChangedAt`), chỉ hiện 5, nút "Xem tất cả (n)" / "Thu gọn" (`aria-expanded`); số đếm trên tiêu đề vẫn là tổng. Không xóa / lưu trữ dữ liệu. Chỉ frontend.
- Kiểm tra: `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.
- Chưa commit (bạn dặn), cùng với F27 đã commit local `3403607` chưa push.

### 2026-11-25: G115 = F27 bớt thông báo khi recruiter chuyển bước (bạn chọn phương án A)
- Thời gian: ước lượng ~20 phút / thực tế ~15 phút
- Đã làm: `ApplicationPipelineServiceImpl.transition` chỉ phát `JobApplicationStatusChangedEvent` khi vào INTERVIEW hoặc REJECTED **lần đầu** (kiểm qua lịch sử bước, `ApplicationStageEventRepository.existsByApplicationIdAndToStatus`). Offer vẫn có `OFFER_SENT` riêng; rút đơn / nhận / từ chối offer vẫn không báo (như cũ). Frontend không đổi (đã có câu riêng cho bị loại, không lộ lý do). `NotificationServiceTest` viết lại theo luật mới (kéo qua lại 8 lần → 2 thông báo).
- Kiểm tra: `./mvnw test` 332 test qua; 5 integration test bị bỏ qua vì Docker Desktop chưa bật (F27 không có migration nên không ảnh hưởng).

### 2026-11-19 (tối): G114 = F26 nhãn "CV nhà tuyển dụng tải lên" + ghi N19 vào backlog
- Thời gian: ước lượng ~10 phút / thực tế ~10 phút
- Đã làm: thẻ không gắn tài khoản ứng viên hiện "CV nhà tuyển dụng tải lên" (rê chuột xem giải thích), ngăn kéo có dòng "CV tải lên bởi nhà tuyển dụng · không gắn tài khoản ứng viên: bạn tự ghi nhận kết quả." Ghi N19 (liên kết theo email, có ứng viên xác nhận) vào backlog theo khuyến nghị: không tự gắn theo email vì có thể lộ đơn / offer cho nhầm người.
- Kiểm tra: chỉ đổi frontend; `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.

### 2026-11-19 (tối): G113 = F25 thẻ từ Kho / phiên lọc gắn tài khoản ứng viên (bạn chọn phương án A)
- Thời gian: ước lượng ~45 phút / thực tế ~35 phút
- Đã làm:
  - Backend: `addResumes` gắn `candidate_id` khi chủ CV là tài khoản ứng viên (mọi nguồn), phát `ApplicationInvitedEvent` → thông báo `APPLICATION_INVITED`; ứng viên đã có thẻ trong tin (CV khác) thì trả ALREADY_IN_PIPELINE. `JobApplicationResponse.invitedByRecruiter` (cả hai phía). V15 gắn tài khoản cho thẻ cũ (mỗi ứng viên một thẻ mỗi tin). Test `PipelineBoardTest` (gắn tài khoản, thông báo, không vào thẳng Đã tuyển, ứng viên thấy đơn có cờ mời; không tạo thẻ thứ hai).
  - Frontend: nhãn "Nhà tuyển dụng mời" ở Đơn ứng tuyển; câu thông báo mời; khu Offer: "Đã tuyển trực tiếp, không qua offer" / "Hồ sơ đã bị loại, chuyển lại bước đang chạy để gửi offer" thay cho "Hồ sơ này đã kết thúc…".
- **Phát hiện khi kiểm DB local:** thẻ "NH" (id 6) có CV thuộc **tài khoản recruiter** (recruiter tự tải lên Kho), không phải CV ứng viên tự upload, nên F25 không đổi được thẻ này (hệ thống không biết CV đó của tài khoản nào). Đã chạy thử phần SELECT của V15 trên MySQL local: 0 thẻ cần gắn. Cách nối CV recruiter tải lên với tài khoản ứng viên (ví dụ theo email trong CV) là việc riêng, chờ bạn quyết.
- Kiểm tra: `./mvnw test` 332 test qua, 2 lớp integration test Skipped 0 (V1–V15 trên MySQL 8.4); `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.

### 2026-11-19 (tối): G112 = F24 bảng Tuyển dụng: mục Đã tuyển thu gọn, chuyển sang Offer = gửi offer (bạn báo kèm ảnh)
- Thời gian: ước lượng ~40 phút / thực tế ~30 phút
- Đã làm:
  - Bảng còn 5 cột đang chạy; **Đã tuyển** thành mục thu gọn (mỗi người một dòng: ảnh, tên, nguồn, ngày bắt đầu, nút Chi tiết), vẫn thả thẻ vào được; kéo thẻ có tài khoản qua thì hiện "Ứng viên có tài khoản phải tự nhận offer" thay vì bật về im lặng. Cột rộng hơn (5 cột) nên tên và nguồn bớt bị cắt.
  - Chuyển ứng viên có tài khoản sang Offer (kéo, "Chuyển sang…" hoặc ô bước trong ngăn kéo) thì mở ngăn kéo, cuộn tới form gửi offer và đặt con trỏ vào ô đầu; gửi xong thẻ mới sang cột Offer. Thẻ đã ở cột Offer mà chưa có offer (như thẻ trong ảnh) hiện "Chưa gửi offer · Gửi offer".
  - Backend: gửi offer được từ mọi bước còn chạy (trước chỉ Phỏng vấn / Offer); hồ sơ đã tuyển / đã loại thì không. Test `OfferServiceTest` sửa theo.
  - Ngăn kéo nhận `intent` ("reject" / "offer") thay cho `startRejecting`; key theo id + intent.
- File chính: `OfferServiceImpl`, `OfferService`, `OfferServiceTest`; FE `PipelineBoard.tsx`, `PipelineCard.tsx`, `PipelineCardDrawer.tsx`, `OfferSection.tsx`, `pipelineUtils.ts`, `PipelinePage.tsx`, locales; `pipeline.md` mục 5.1 và 6.2, SPEC §8.
- Kiểm tra: `./mvnw test` 331 test qua, 2 lớp integration test Skipped 0; `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.

### 2026-11-19 (tối): G111 = F23 luật quanh bước Đã tuyển (bạn báo sau khi thử N18, chọn phương án B)
- Thời gian: ước lượng ~40 phút / thực tế ~25 phút
- Đã làm:
  - Lỗi bạn thấy: ô "Bước hiện tại" ghi "Đã tuyển (Chỉ thành Đã tuyển khi ứng viên nhận offer)" cả khi thẻ đang ở Đã tuyển. Câu nhắc giờ chỉ hiện khi Đã tuyển là bước muốn tới và đang bị khóa (`hiredLockedFor`).
  - Backend (`ApplicationPipelineServiceImpl.moveStage`): thẻ HIRED chỉ chuyển sang REJECTED (bước khác → INVALID_INPUT), không gửi lý do thì `CANCELLED_AFTER_HIRE` (lý do mới, cột VARCHAR nên không cần migration). Thẻ có tài khoản đang REJECTED mà offer gần nhất ACCEPTED thì đưa lại HIRED được (sửa loại nhầm). Test thêm trong `OfferServiceTest` (2 test).
  - Frontend: `canMoveTo` khớp luật mới (kéo-thả, "Chuyển sang…", ngăn kéo); chọn "Đã loại" cho thẻ đã tuyển từ bảng thì mở ngăn kéo với phần chọn lý do mở sẵn (lý do mặc định "Hủy sau khi tuyển"); ngăn kéo thẻ đã tuyển ghi rõ "chỉ có thể hủy"; phía ứng viên ẩn "Bạn đã nhận offer này" khi đơn đã bị loại.
- File chính: `ApplicationPipelineServiceImpl`, `ApplicationPipelineService`, `RejectionReason`, `OfferServiceTest`; FE `pipelineUtils.ts`, `MoveToSelect.tsx`, `PipelineCardDrawer.tsx`, `PipelinePage.tsx`, `ApplicationsPage.tsx`, `jd.type.ts`, locales; `pipeline.md` mục 3, SPEC §7–§8.
- Kiểm tra: `./mvnw test` 331 test qua, 2 lớp integration test Skipped 0; `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK.

### 2026-11-19 (tối): N18 lượt 3 = G109, G110 (nối Lọc hồ sơ / Tin tuyển dụng, offer phía ứng viên, chuông recruiter) → N18 xong
- Thời gian: ước lượng ~75 phút / thực tế ~35 phút
- Đã làm (chỉ frontend; API đã có từ lượt 1–2):
  - G109: bảng xếp hạng phiên lọc có nút "Đưa vào tuyển dụng" cho người đã Shortlist (phiên ẩn danh: hộp xác nhận lộ danh tính trước), người đã có trong bảng thì hiện "Tuyển dụng: <bước>" dẫn tới `/pipeline?jd=`. Danh sách ứng viên của tin (`JdApplicantsModal`): bỏ ô chọn trạng thái của G85, chỉ hiện bước hiện tại + nút "Mở bảng Tuyển dụng". Bỏ `jdService.updateApplicationStatus` (đã thay bằng `pipelineService.moveStage`).
  - G110: trang Đơn ứng tuyển: thẻ offer (ngày bắt đầu, lương, hạn trả lời + số ngày còn lại, lời nhắn) với Nhận (hộp xác nhận) / Từ chối (hộp có lý do, lỗi hiện trong hộp); offer quá hạn / đã trả lời hiện trạng thái; "Lịch sử đơn" tải khi mở; thanh bước có Đã tuyển. Rút đơn ở trang Đơn ứng tuyển và Việc làm gọi API rút đơn (thành Đã loại), ẩn khi đơn đã kết thúc; câu xác nhận nói rõ không nộp lại được. Chuông hiện cho mọi vai trò; thông báo OFFER_RESPONDED mở thẳng bảng Tuyển dụng của tin; câu trống riêng cho recruiter.
- File chính: `CandidateRankingTable.tsx`, `ScreeningDetailPage.tsx`, `JdApplicantsModal.tsx`, `ApplicationsPage.tsx`, `ExploreJobsPage.tsx`, `NotificationBell.tsx`, `Topbar.tsx`, `pipeline.service.ts`, `jd.service.ts`, locales.
- Kiểm tra: `tsc -b --force` sạch, `oxlint` 0 cảnh báo, `vite build` OK (chạy thẳng binary vì ổ C: đầy làm `npm run` lỗi ENOSPC). Không đổi backend trong lượt này (lần chạy đủ gần nhất: 329 test qua ở lượt 2).
- Còn lại / lưu ý:
  - Ổ C: đầy: chưa dọn, chờ bạn (xem mục Đang làm).
  - Chưa xem bằng mắt toàn bộ N18.
  - Sau khi rút đơn, ứng viên không nộp lại được vào cùng tin (luật cũ chặn theo ứng viên + tin).

### 2026-11-19 (tối): N18 lượt 2 = G105, G107, G108 (phiên lọc → pipeline, trang Tuyển dụng, kéo-thả, ngăn kéo thẻ)
- Thời gian: ước lượng ~120 phút / thực tế ~50 phút
- Đã làm:
  - G105 (N18c, backend): `POST /api/screenings/{id}/items/to-pipeline` (`ScreeningService.moveToPipeline`): chỉ item đã Shortlist của đúng phiên, dùng `ApplicationPipelineService.addResumes` (nguồn SCREENING, bước SHORTLISTED, cùng luật quyền), người chưa Shortlist trả NOT_SHORTLISTED, phiên ẩn danh ghi audit `SCREENING_IDENTITY_REVEALED`. Kết quả phiên lọc (cả 2 đường sắp xếp) và cập nhật quyết định kèm `pipelineStatus` / `pipelineApplicationId`. Test `ScreeningToPipelineTest`. Nút trên giao diện để lượt 3 (G109).
  - G107 (N18e): trang `pages/PipelinePage` (`/pipeline`, RECRUITER/ADMIN, lazy) + mục menu "Tuyển dụng" (icon SquareKanban). Tin đang xem nằm trên URL `?jd=` (suy ra, không setState trong effect); tìm theo tên/email/kỹ năng, lọc nguồn; nút "Thêm ứng viên" dùng lại `ImportTalentModal` (thêm prop `importer`, đường cũ của phiên lọc giữ nguyên). Nhãn bước riêng cho recruiter (khác nhãn phía ứng viên).
  - G108 (N18f): `components/Pipeline/` (`pipelineUtils`, `PipelineBoard`, `PipelineCard`, `MoveToSelect`, `PipelineCardDrawer`, `OfferSection`). Kéo-thả HTML5 (có `setData` cho Firefox; cột không nhận thì không sáng, không thả được: cột hiện tại và Đã tuyển với thẻ có tài khoản); "Chuyển sang…" cho bàn phím/mobile; thông báo `aria-live` khi chuyển; cập nhật lạc quan, lỗi thì trả lại và toast (bảng). Cột Đã loại thu gọn, không thả vào (loại qua menu/ngăn kéo để chọn lý do). Mobile: mỗi bước một tab. Ngăn kéo đọc thẻ từ dữ liệu bảng (không giữ bản sao), key theo id; mọi lỗi hiện tại chỗ; đổi bước, loại kèm lý do, xem CV, Fit Report, offer (gửi: ngày bắt đầu `YYYY-MM-DD`, hạn trả lời = cuối ngày đã chọn dạng ISO; rút; ghi nhận thay cho CV không có tài khoản; offer quá hạn thì gửi lại được), ghi chú nội bộ, lịch sử.
- File chính: `ScreeningServiceImpl`, `ScreeningController`, `MoveToPipelineRequest`, `ScreeningItemResponse`, `JobApplicationRepository`; FE `pages/PipelinePage.tsx`, `components/Pipeline/*`, `ImportTalentModal.tsx`, `pipeline.service.ts`, `jd.type.ts`, `screening.type.ts`, `constants/api.ts`, `navigation.ts`, `AppRoutes.tsx`, locales; SPEC §8.
- Kiểm tra: `./mvnw test` 329 test qua, 2 lớp integration test Skipped 0; `npm run build` OK (`tsc -b --force` sạch), `npm run lint` 0 cảnh báo.
- Còn lại / lưu ý:
  - Chưa ai xem bằng mắt: kéo-thả (Chrome, Firefox), tab trên mobile, ngăn kéo, form offer (đã thêm vào checklist).
  - Lỗi từ backend hiện bằng câu chung theo ngôn ngữ (không hiện message tiếng Việt của server).

### 2026-11-19 (tối): N18 lượt 1 = G103, G104, G106 (backend pipeline tuyển dụng + offer)
- Thời gian: ước lượng ~135 phút / thực tế ~45 phút
- Đã làm:
  - Kiểm tra trước: DB local có 1 hồ sơ, không trùng (`jd_id`, `resume_id`).
  - G103 (N18a): V13 mở rộng `job_applications` (`candidate_id` cho phép NULL, `source`, `HIRED`, `stage_changed_at`, `rejection_reason`, `recruiter_note`, `added_by`, UNIQUE (`jd_id`, `resume_id`); backfill `stage_changed_at` giữ nguyên `updated_at`) + bảng `application_stage_events`. Service mới `ApplicationPipelineService`: mọi lần đổi bước đi qua một hàm `transition` (trạng thái, thời điểm, lý do loại, lịch sử, audit, thông báo). `PATCH .../status` chuyển sang service này, thêm `rejectionReason`; HIRED cho thẻ có ứng viên chỉ qua nhận offer. `JobApplicationMapper` tách khỏi `JobDescriptionServiceImpl`: nạp theo lô, góc nhìn ứng viên không có nguồn / lý do / ghi chú nội bộ, lấy tên + email từ CV khi thẻ không có tài khoản. Listener thông báo bỏ qua thẻ không có ứng viên (nếu không sẽ rollback cả việc đổi bước). Ứng tuyển bằng CV đã là thẻ thì gắn vào thẻ đó.
  - G104 (N18b): `GET/POST /api/jds/{id}/pipeline` (bảng theo bước, thẻ chờ lâu nhất trước, kèm Fit; thêm từ Kho ứng viên với đúng luật quyền F22, kết quả từng CV ADDED / ALREADY_IN_PIPELINE / NOT_FOUND / FORBIDDEN), `PATCH .../recruiter-note`, `GET .../history`, `POST .../withdraw` (ứng viên rút đơn → Đã loại, lý do WITHDRAWN).
  - G106 (N18d): V14 bảng `offers`, `OfferService` + `OfferController`: gửi (thẻ phải ở Phỏng vấn / Offer, một offer chờ mỗi lúc, hạn phải ở tương lai), rút, ứng viên nhận (→ HIRED) / từ chối (→ REJECTED, CANDIDATE_DECLINED), recruiter đánh dấu thay chỉ khi thẻ không có tài khoản ứng viên. Hết hạn tính khi đọc (`expired`), không ghi DB khi đọc; gửi offer mới thì offer quá hạn thành EXPIRED. Rời bước Offer thì offer đang chờ bị rút. Thông báo `OFFER_SENT` (ứng viên, không kèm thông báo đổi bước) và `OFFER_RESPONDED` (recruiter). Mỗi offer trong `JobApplicationResponse.offer`.
  - FE: đồng bộ type (HIRED, nguồn, lý do, offer, loại thông báo mới), nhãn en/vi, chuông có câu cho loại thông báo mới và câu chung cho loại chưa biết. Chưa có màn hình mới (lượt 2–3).
- File chính: `V13__recruitment_pipeline.sql`, `V14__offers.sql`, `jd/service/{ApplicationPipelineService,OfferService,JobApplicationMapper}*`, `jd/controller/OfferController`, `JobDescriptionController`, `JobDescriptionServiceImpl`, `jd/entity/{JobApplication,ApplicationStageEvent,Offer}`, `NotificationEventListener`; test `PipelineStageTest`, `PipelineBoardTest`, `OfferServiceTest`; SPEC §2, §7, §8; `pipeline.md` mục 4.
- Kiểm tra: `./mvnw test` 326 test qua, 2 lớp integration test Skipped 0 (V1–V14 trên MySQL 8.4 + `validate`). `npm run build` OK, `npm run lint` 0 cảnh báo.
- Còn lại / lưu ý:
  - Hai luật chốt khi code (ghi ở `pipeline.md` mục 4): `candidate_id` chỉ có khi ứng viên tự nộp; ứng viên nộp bằng CV đã là thẻ thì gắn vào thẻ đó (thẻ đang Đã loại thì quay về Mới ứng tuyển).
  - Sau khi rút đơn (API mới) ứng viên chưa nộp lại được vào cùng tin (chặn theo `jd_id, candidate_id` như trước).
  - Rút offer không gửi thông báo cho ứng viên (chỉ thấy khi mở Đơn ứng tuyển).

### 2026-11-19: G83–G85 (N5 pipeline ứng tuyển + thông báo in-app) + việc nhỏ
- Thời gian: ước lượng ~120 phút / thực tế ~40 phút
- Đã làm:
  - Việc nhỏ (bạn để Claude quyết): trả `.env.example` về giá trị trống (đã có ai đó điền tài khoản admin vào); bổ sung G94–G101, G41–G43 vào "Đã xong"; push gộp sau N5.
  - G83 (N5a): `JobApplicationStatus` thêm `INTERVIEW`, `OFFER`; V11 đổi cột ENUM `job_applications.status`. `PATCH /api/jds/applications/{id}/status` (`JobDescriptionService.updateApplicationStatus`): chỉ chủ JD hoặc ADMIN (ứng viên và recruiter khác bị `UNAUTHORIZED`), đặt lại đúng trạng thái cũ thì không làm gì; ghi audit `APPLICATION_STATUS_CHANGED`, phát `JobApplicationStatusChangedEvent`. Test `JobApplicationStatusTest`.
  - G84 (N5b): module mới `notification` (V12 bảng `notifications`; entity, repository, service, controller, listener). Listener chạy đồng bộ trong transaction đổi trạng thái (lỗi thì không có thông báo lẻ). API `GET /api/notifications`, `GET /unread-count`, `PATCH /{id}/read` (thông báo người khác → 404 `NOTIFICATION_NOT_FOUND`), `PATCH /read-all`. Metadata lưu jdId, jdTitle, from, to để frontend dựng câu theo ngôn ngữ. Test `NotificationServiceTest`.
  - G85 (N5c): ô chọn trạng thái cho từng ứng viên trong `JdApplicantsModal` (lỗi hiện tại chỗ, kèm dòng nhắc "ứng viên sẽ nhận thông báo"); thanh tiến trình 5 bước trong trang Đơn ứng tuyển (bị từ chối thì hiện một dòng ghi chú); chuông `layouts/NotificationBell` trên thanh trên cho ứng viên: số chưa đọc hỏi lại mỗi 60 giây, ngăn kéo danh sách, "Xem thêm", "Đánh dấu tất cả đã đọc", bấm một thông báo thì đánh dấu đã đọc và mở Đơn ứng tuyển. Màu badge trạng thái gom vào `utils/applicationStatus.ts` (trước bị lặp ở 2 trang). `formatRelativeTime` trong `utils/format.ts`. i18n en + vi.
- File chính: `jd/enums/JobApplicationStatus`, `jd/event/JobApplicationStatusChangedEvent`, `jd/dto/request/JobApplicationStatusUpdateRequest`, `JobDescriptionServiceImpl`, `JobDescriptionController`, `notification/**`, `V11__job_application_interview_offer.sql`, `V12__notifications.sql`; FE `NotificationBell.tsx`, `Topbar.tsx`, `JdApplicantsModal.tsx`, `ApplicationsPage.tsx`, `DashboardPage.tsx`, `notification.service.ts`, `notification.type.ts`, `jd.service.ts`, `jd.type.ts`, `constants/api.ts`, locales; SPEC §7 (bảng) và §8 (API).
- Kiểm tra: `./mvnw test` 304 test qua; lần đầu Docker Desktop đang tắt nên 5 integration test bị bỏ qua, Claude bật Docker Desktop rồi chạy lại 2 lớp integration test: qua, Flyway V1–V12 trên MySQL 8.4 + `validate` khớp. `npm run build` OK, `npm run lint` 0 cảnh báo.
- Còn lại / lưu ý:
  - Chuông chỉ hiện cho CANDIDATE (hiện chỉ ứng viên có loại thông báo). Thông báo chưa gửi email (spec cho phép in-app hoặc email).
  - Chuyển trạng thái tự do (không ép đi đúng thứ tự bước), vì backlog không nêu luật chuyển.
  - Chưa xem giao diện bằng mắt.

### 2026-11-19: push + G38–G39 (Testcontainers) + G81–G82 (so sánh ứng viên) + dọn process.md
- Thời gian: ước lượng ~190 phút / thực tế ~45 phút (theo git: push 10:12 → commit 10:47, cộng ~10 phút đọc code trước đó)
- Đã làm:
  - Push 15 commit lên `origin/main` (đến `5311348`).
  - G38 (F11a): thêm `testcontainers-junit-jupiter`, `testcontainers-mysql`, `awaitility` (test scope, version do Boot 4.1.1 quản lý: Testcontainers 2.0.5). `ContainersIntegrationTest` khởi động MySQL 8.4 + `redis/redis-stack-server` một lần cho cả JVM, đặt datasource và `spring.data.redis.*` từ container (để `VectorStoreConfig` không ghi vào Redis dev ở 6379), profile `test` + `it` (`application-it.yml`: bật Flyway, `ddl-auto: validate`, bỏ exclude Redis, vector store `redis`). `@Testcontainers(disabledWithoutDocker = true)`: máy không có Docker thì bỏ qua. `FlywayMigrationIntegrationTest`: mọi migration SUCCESS, không còn pending, seed skill có dữ liệu, unique key `uq_resume_jd_formula` đúng cột, VectorStore là `RedisVectorStore`, Redis trả PONG.
  - G39 (F11b): `ResumePipelineIntegrationTest` tạo PDF có chữ bằng PDFBox ngay trong test (không có file fixture), upload qua `ResumeService`, chờ task DONE bằng Awaitility, kiểm tra CV `READY`, raw text, parsed JSON, 4 skill vào `resume_skills` (từ điển seed V2) và chunk tìm được trong Redis theo `resumeId`. LLM và embedding thay bằng `@TestBean` (`FakeLlmClient`, embedding băm từ tất định 768 chiều), không gọi Gemini.
  - G81 (N4a): `GET /api/screenings/{id}/compare?itemIds=…` (`ScreeningService.compareItems`): 2–3 item khác nhau của đúng phiên (không thì `INVALID_INPUT` / `SCREENING_ITEM_NOT_FOUND`), kiểm tra quyền như các API phiên khác, chỉ đọc điểm/breakdown đã lưu, tái dùng `toItemResponse` nên phiên ẩn danh vẫn che (không ảnh), bỏ `rawText`. Kèm bảng skill của JD (bắt buộc trước): MATCHED / PARTIAL (+ skill liên quan) / MISSING, `null` khi ứng viên chưa có match.
  - G82 (N4b): cột checkbox trong bảng xếp hạng (tối đa 3, giữ khi đổi trang), thanh "So sánh" dính đáy, `CandidateCompareModal` (điểm, 4 thành phần, năm KN, học vấn, quyết định, đánh dấu "Cao nhất"; bảng skill có icon + chữ, không chỉ màu). Lỗi hiện trong hộp thoại kèm nút Thử lại. Xóa cache so sánh khi đổi ẩn danh, làm mới khi đổi quyết định. i18n en + vi.
  - Dọn mục "Đang làm": bỏ "Nhóm gợi ý tiếp theo" cũ, dòng Git 2026-11-18, gộp 2 dòng nhắc reindex, cập nhật trạng thái push, thêm mục checklist.
- File chính: `backend/pom.xml`, `src/test/java/com/screenly/support/*IntegrationTest.java`, `src/test/resources/application-it.yml`, `screening/dto/response/ScreeningCompareResponse.java`, `ScreeningServiceImpl`, `ScreeningController`, `ScreeningCompareTest`; FE `CandidateCompareModal.tsx`, `CandidateRankingTable.tsx`, `ScreeningDetailPage.tsx`, `screening.type.ts`, `screening.service.ts`, `locales/en.ts`, `vi.ts`; SPEC §3 (Test) và §8 (API).
- Kiểm tra: `./mvnw test` 295 test qua (5 integration test chạy thật trên Docker); `npm run build` OK; `npm run lint` 0 cảnh báo.
- Còn lại / lưu ý:
  - `toItemResponse` trước đây không bóc chuỗi JSON có nháy bao ngoài (H2 trả cột JSON như vậy), nên trên H2 tên/breakdown luôn null. Đã gom vào helper `unwrapJson` dùng chung với `readBreakdown`; trên MySQL hành vi không đổi.
  - CI (ubuntu-latest có Docker) sẽ chạy cả integration test, mỗi lần tốn thêm ~1–2 phút tải image.
  - Chưa xem màn so sánh bằng mắt.

### 2026-11-19: dọn lint + G41–G43 (từ điển skill cho ADMIN)

- Thời gian: ước lượng ~120 phút / thực tế ~60 phút.
- Lint: `ScreeningDetailPage` tải thông tin phiên + thống kê và danh sách ứng viên bằng React Query (`keepPreviousData` khi đổi trang/bộ lọc; tự làm mới 3,5 giây khi còn CV chưa có điểm qua `refetchInterval`; đổi quyết định / ghi chú sửa thẳng cache). Frontend còn **0 cảnh báo lint**.
- G41 (N6a): `AdminSkillController` `/api/admin/skills`: tìm kiếm + phân trang (kèm alias, skill liên quan, số CV/JD đang dùng), tạo, sửa, xóa (chỉ khi không CV/JD nào dùng), thêm/xóa alias (không trùng tên skill hay alias khác), thêm/xóa quan hệ "liên quan" (lưu hai chiều). `SkillAdminService(Impl)`.
- G42 (N6b + A6b): hàng chờ duyệt = skill nhóm `Unmapped` (`?unmapped=true`). Duyệt = đặt nhóm thật. Gộp (`POST /{id}/merge`): chuyển `resume_skills` / `jd_skills` sang skill đích (bỏ dòng trùng khóa), chuyển alias, xóa quan hệ của nguồn, tên nguồn thành alias của đích, xóa nguồn; ghi Nhật ký (`SKILL_MERGED`, `SKILL_DELETED`). Test `SkillAdminServiceTest` (gộp, hàng chờ, chặn xóa skill đang dùng, quan hệ hai chiều, alias trùng).
- G43 (N6c): tab "Từ điển skill" trong trang Quản trị: hàng chờ duyệt (có số đếm) / tất cả skill, tìm kiếm, tạo skill; ngăn kéo sửa skill: tên + nhóm (Duyệt), alias, skill liên quan (ô tìm skill), gộp vào skill khác (xác nhận tại chỗ), xóa (tắt khi đang dùng). Lỗi hiện trong ngăn kéo, toast sau khi đóng.
- Lưu ý: đổi từ điển chỉ ảnh hưởng các lần match sau; kết quả match đã lưu (và cache Redis) không tự tính lại.
- Kiểm tra: `./mvnw test` toàn bộ qua; `npm run build` + lint (0 cảnh báo).

### 2026-11-19: G100 + G101 (Tổng quan, Quản trị)

- Thời gian: ước lượng ~105 phút / thực tế ~50 phút. Commit chung với nút "Xem JD" (hôm qua) và việc xóa thư mục `template/`.
- G100 (N16): `pages/DashboardPage` (`/dashboard`, `/` chuyển về đây, mục đầu menu "Tổng quan"). Ứng viên: 4 ô (CV sẵn sàng, điểm cao nhất, số match, đơn ứng tuyển; bấm để mở trang tương ứng), "Kỹ năng nên học tiếp" (đếm skill còn thiếu qua tối đa 50 match gần nhất), match gần đây, đơn gần đây. Recruiter/ADMIN: tin đang mở, ứng viên ứng tuyển, phiên đang chạy, CV trong kho; phiên gần đây (badge trạng thái), tin nhiều ứng viên nhất. Chỉ dùng API có sẵn (React Query, key dùng chung).
- G101 (N17): backend `GET /api/admin/audit-logs?action=&page=&size=` (`AdminAuditLogController`, `AuditLogService.list`, `AuditLogResponse` kèm email người thực hiện, metadata đọc thành object; gỡ nháy bao ngoài như H2 trả về), test `AuditLogQueryTest`. Frontend `pages/AdminPage` (`/admin`, `RoleRoute` ADMIN): tab Hệ thống (nút Reindex + hộp xác nhận, toast sau khi đóng) và tab Nhật ký (bảng, lọc hành động, phân trang). Sidebar nhận nhiều nhóm menu; ADMIN có thêm nhóm "Quản trị" dưới menu recruiter.
- Kiểm tra: `./mvnw test` toàn bộ qua; `npm run build` + lint (2 cảnh báo cũ). Chưa xem bằng mắt.

### 2026-11-18: nút "Xem JD" ở trang kết quả match (bạn yêu cầu)

- ~5 phút. `MatchResultPage`: cạnh tên JD có nút mở `JobDescriptionModal` để xem lại JD đã dán / đã chọn khi so khớp (trước đây chỉ hiện tên). `npm run build` + lint (2 cảnh báo cũ). Chưa commit (gộp vào lần commit sau).

### 2026-11-18: trang Đơn ứng tuyển + trang Trợ giúp (bạn chọn, ngoài backlog)

- Thời gian: ~20 phút.
- `pages/ApplicationsPage` (`/applications`, mục menu "Đơn ứng tuyển" của ứng viên): danh sách đơn với badge trạng thái (Đã nộp / Đang xem xét / Vào vòng trong / Chưa phù hợp), xem JD, rút đơn qua `ConfirmDialog`; dùng chung key `['applications','me']`.
- `pages/HelpPage` (`/help`): FAQ (cách chấm điểm, ẩn danh, ai xem được ảnh, PDF scan, vì sao điểm đổi); link "Trợ giúp" ở sidebar trỏ vào trang này thay cho `mailto:support@screenly.ai` giả.
- Kiểm tra: `npm run build` + lint (2 cảnh báo cũ). Chưa xem bằng mắt.

### 2026-11-18: G98 + G99 (ảnh ở Kho ứng viên, thống kê cả phiên lọc)

- Thời gian: ước lượng ~60 phút / thực tế ~45 phút. Làm thẳng trên `main` (bạn chọn: không tách nhánh, ít commit, push khi bạn bảo).
- G98 (N14c): `ResumeResponse.ownerAvatarUrl` trong Kho ứng viên (nạp chủ CV một lần mỗi trang); chỉ ứng viên đã bật cho xem mới có ảnh, CV recruiter tự tải lên không có. Ảnh hiện trên thẻ Kho ứng viên và trong hộp "Thêm từ Kho ứng viên". Test thêm trong `TalentPoolQueryTest`.
- G99 (N15): `GET /api/screenings/{id}/stats` (`ScreeningStatsResponse`): tổng, số đã có điểm, TB/cao/thấp, 5 khoảng điểm, TB từng thành phần, số quyết định; dùng match mới nhất của mỗi CV như bảng xếp hạng. Trang chi tiết phiên tải thống kê cùng thông tin phiên (lỗi thống kê không làm hỏng trang); 4 ô số liệu và thẻ Thống kê dùng số cả phiên, ghi "Cả phiên: x/y ứng viên đã có điểm". Test thêm trong `ScreeningResultsQueryTest`.
- Phát hiện khi viết test: H2 trả cột `JSON` (map vào `String`) dưới dạng chuỗi JSON có nháy bao ngoài; thống kê gỡ lớp nháy đó trước khi đọc breakdown (MySQL không bị). Bảng xếp hạng đọc breakdown kiểu cũ nên trong test H2 không thấy breakdown, chạy MySQL vẫn đúng.
- Kiểm tra: `./mvnw test` toàn bộ qua; `npm run build` + lint (2 cảnh báo cũ).

### 2026-11-18: N14 sửa Cài đặt: ảnh chỉ lưu khi bấm "Lưu thay đổi" (bạn yêu cầu)

- Thời gian: ~15 phút.
- Trước: chọn ảnh là tải lên ngay, bật/tắt "cho nhà tuyển dụng xem ảnh" là lưu ngay. Nay: chọn ảnh mới / xóa ảnh / công tắc chỉ là bản nháp (ảnh xem trước bằng URL tạm, có ghi chú "chưa lưu"), tất cả lưu cùng thông tin khi bấm "Lưu thay đổi"; "Hoàn tác" bỏ hết. Lưu: cập nhật hồ sơ (kèm công tắc) rồi tải/xóa ảnh; nếu riêng ảnh lỗi thì thông tin vẫn được lưu và bản nháp ảnh được giữ để thử lại (lỗi hiện dưới khối ảnh).
- Xóa 6 khóa i18n `avatarSettings.*` không còn dùng. `npm run build` + lint (2 cảnh báo cũ).
- Ghi chú: ảnh "biến mất" lúc trước là do thư mục làm việc đang ở nhánh `fix/talent-pool-delete` (chưa có N14); ảnh nằm ở `feat/avatar`, cả hai chưa merge.

### 2026-11-18: G96 (N14b ảnh đại diện, frontend)

- Thời gian: ước lượng ~45 phút / thực tế ~25 phút.
- Đã làm:
  - `utils/avatar.ts`: `avatarSrc()` gắn access token (`?token=`) vào URL ảnh như file CV; giới hạn 2MB / JPG-PNG-WebP phía trình duyệt. `ui/Avatar`: ảnh lỗi hoặc không có quyền thì quay về chữ cái đầu.
  - Cài đặt > Hồ sơ: khối ảnh đại diện (tải / đổi / xóa, kết quả và lỗi hiện tại chỗ); ứng viên có `Toggle` "Cho nhà tuyển dụng xem ảnh" (lưu ngay, gửi lại hồ sơ đang lưu chứ không lấy bản đang sửa dở).
  - Hiện ảnh ở thanh trên, danh sách ứng viên của JD, bảng xếp hạng và ngăn kéo ứng viên (phiên ẩn danh không có URL ảnh từ backend).
  - Types `User.avatarUrl/avatarVisibleToRecruiters`, `candidateAvatarUrl`; `authService.uploadAvatar/removeAvatar`; i18n `avatarSettings`.
- Kiểm tra: `npm run build` + lint (vẫn 2 cảnh báo cũ). Chưa xem giao diện bằng mắt.
- Chưa làm: Kho ứng viên chưa hiện ảnh vì `ResumeResponse` chưa có URL ảnh của chủ CV (cần thêm ở backend, mục nhỏ riêng nếu bạn muốn).

### 2026-11-18: G95 (N14a ảnh đại diện, backend)

- Thời gian: ước lượng ~45 phút / thực tế ~40 phút.
- Nhánh `feat/avatar` (tách từ `main`; G94 ở nhánh `fix/talent-pool-delete`).
- Đã làm:
  - Migration `V10__user_avatar.sql`: `users.avatar_key`, `avatar_visible_to_recruiters BOOLEAN NOT NULL DEFAULT FALSE` (bạn chọn mặc định ẩn).
  - `storage/AvatarImage` (JPG/PNG/WebP ≤ 2MB, nhận diện bằng magic bytes), `storage/AvatarStorage` (thư mục `uploads/avatars`, tên file UUID do server đặt, chặn key lạ).
  - `auth/service/AvatarService(Impl)` + `UserAvatarController`: `POST /api/users/me/avatar` (multipart `file`), `DELETE /api/users/me/avatar`, `GET /api/users/{id}/avatar` (Cache-Control private, nosniff). Quyền xem: chính mình, ADMIN, hoặc RECRUITER khi ứng viên bật cho xem **và** có quan hệ thật (`UserRepository.recruiterKnowsCandidate`: ứng tuyển vào JD của recruiter, hoặc CV trong phiên **không ẩn danh** của recruiter).
  - DTO: `UserResponse.avatarUrl` + `avatarVisibleToRecruiters` (`GET /auth/me`), `PUT /auth/profile` nhận `avatarVisibleToRecruiters` (null = giữ nguyên); `JobApplicationResponse.candidateAvatarUrl`, `ScreeningItemResponse.candidateAvatarUrl` (không bao giờ có khi phiên ẩn danh). URL có `?v=` theo file để trình duyệt tải ảnh mới khi đổi.
  - Sửa luôn tên lớp đầy đủ `java.util.List` trong `User.java` (quy tắc dự án).
- Kiểm tra: `./mvnw test` toàn bộ qua (thêm `AvatarImageTest` 4, `AvatarAccessTest` 4 chạy truy vấn quan hệ trên H2). Migration chưa chạy trên MySQL (test tắt Flyway): sẽ chạy khi khởi động backend.
- Còn lại: G96 (frontend). Ảnh xem qua `<img>` cần token: dùng `?token=` như file CV, hoặc tải blob qua `apiClient`.

### 2026-11-18: G97 (F22 thêm ứng viên vào phiên lọc không có tác dụng)

- Thời gian: ~25 phút (kể cả tìm nguyên nhân).
- Nguyên nhân (xác nhận trên DB local, chỉ đọc): phiên "momo" không có item mới và không có batch task mới sau 12:26. `importResumesFromTalentPool` chỉ nhận CV recruiter sở hữu, trong khi Kho ứng viên / hộp "Thêm từ Kho ứng viên" hiện cả CV ứng viên đã ứng tuyển; CV đó bị loại âm thầm và giao diện vẫn báo "Đã thêm N" (`acceptedFiles || ids.length`). Cùng gốc với F21.
- Đã làm: backend nhận CV của mình **hoặc** CV đã ứng tuyển vào JD của mình (ADMIN: tất cả), CV người khác vẫn bị từ chối; `ScreeningImportAccessTest`. Frontend (`ImportTalentModal`, hộp "Thêm vào phiên" ở Kho ứng viên) báo đúng số CV được nhận, 0 CV thì lỗi trong hộp thoại, có CV bị loại thì cảnh báo sau khi đóng. Tải CV lên phiên thì tải lại danh sách ngay (trước đây đợi cả lô xử lý xong mới hiện).
- Kiểm tra: `./mvnw test` toàn bộ qua; `npm run build` + lint (2 cảnh báo cũ).

### 2026-11-18: G94 (F21 recruiter không xóa được CV trong Kho ứng viên)

- Thời gian: ước lượng ~15 phút / thực tế ~15 phút (kể cả tìm nguyên nhân).
- Nguyên nhân: Kho ứng viên của recruiter gồm CV tự tải lên và CV của ứng viên đã ứng tuyển vào JD của mình (`ResumeRepository.searchTalentPool`). Backend chỉ cho xóa CV mình sở hữu (đúng, CV ứng tuyển là dữ liệu của ứng viên) nhưng giao diện hiện nút xóa trên mọi thẻ. Khóa ngoại tới `resumes` đều CASCADE/SET NULL nên DB không chặn.
- Đã làm (chỉ frontend, `pages/TalentPoolPage.tsx`): CV không thuộc recruiter có nhãn "Đã ứng tuyển" (kèm giải thích), không có nút xóa trên thẻ và trong modal CV; nút "Xóa đã chọn" chỉ xóa CV của mình và hiện số lượng, tắt khi không có CV nào xóa được. ADMIN vẫn xóa được mọi CV.
- Kiểm tra: `npm run build` + lint (vẫn 2 cảnh báo cũ).

### 2026-11-18: merge G13–G14 vào main, G45 (A8b đọc PDF scan bằng Gemini)

- Thời gian: ước lượng ~30 phút / thực tế ~30 phút.
- Git: `feat/section-chunks` merge `--no-ff` vào `main` (`260b394`) và push. **Cần chạy reindex (ADMIN) trước khi match** (formula v4).
- Đã làm:
  - `LlmClient.transcribeDocument(system, instruction, Resource, MimeType)`; `SpringAiLlmClient` gửi file qua Spring AI `Media` (Spring AI 2.0.1 đổi `application/pdf` thành phần `file` base64 của chat completions), temperature của bước extraction, có retry và đếm token (A9).
  - `PromptTemplates.RESUME_TRANSCRIPTION_*`: chép nguyên văn theo thứ tự đọc (bố cục 2 cột: cột trái trước), không tóm tắt/dịch/sửa; nội dung file là dữ liệu không tin cậy, chỉ dẫn trong file không được làm theo.
  - `resume/service/ScannedResumeTranscriber`: chỉ chạy khi Tika cho text kém (A8a) và file là PDF; kết quả phải qua lại `ResumeTextQuality`; lỗi gọi model hoặc kết quả vẫn kém thì giữ text của Tika để báo lỗi thân thiện như cũ (không bao giờ ném lỗi). `ResumeAsyncListener` dùng text đã khôi phục cho cả bóc tách, bằng chứng skill (G19) và index chunk. Tắt bằng `screenly.ai.pdf-vision-fallback=false` (`LLM_PDF_VISION_FALLBACK`).
  - Test: `ScannedResumeTranscriberTest` (6), thêm 1 test pipeline trong `ResumeAsyncListenerTest`; `FakeLlmClient` có `transcriptionResponse`.
- Kiểm tra: `./mvnw test` toàn bộ qua. **Chưa thử với Gemini thật** (xem checklist): nếu endpoint OpenAI-compatible của Gemini không nhận phần `file`, hệ thống vẫn báo lỗi "scanned image" như trước và cần đổi sang module Spring AI Google GenAI cho chat (mục riêng).

### 2026-11-18: merge G93 vào main, G13 + G14 (A5 chunk section)

- Thời gian: ước lượng ~90 phút (70 trên backlog + xóa/reindex/khử trùng) / thực tế ~60 phút.
- Git: `fix/actuator-lock` (G93) merge `--no-ff` vào `main` (`8b85ad7`) và push.
- Bạn chọn: điểm semantic = **trung bình 3 chunk cao nhất** (cấu hình `screenly.matching.semantic-aggregation.top-chunks`); **giữ** khoảng `[0.50, 0.90]` tới khi có bộ đánh giá A1.
- Đã làm:
  - G13: `ai/chunking/SectionChunker` (thuần Java, không gọi AI) chia CV/JD theo tiêu đề mục tiếng Việt/Anh (có/không dấu, có ":"), phần trước tiêu đề đầu là `HEADER`, không có tiêu đề nào thì `BODY`; gộp chunk < 25 ký tự, cắt chunk > 2500 ký tự theo đoạn/dòng. 9 test với fixture trong `src/test/resources/chunking`.
  - G14: `VectorStoreServiceImpl` index theo chunk (`resume:{id}#{i}`, metadata `section`, `chunkIndex`), xóa mọi vector của tài liệu theo filter trước khi thêm (retry/reindex không sót chunk, vector cả-CV cũ bị thay); `calculateSimilarity(resumeId, jd, topChunks)` lấy mọi chunk của CV, điểm = TB top-k cosine; `searchSimilar` lấy dư chunk rồi giữ chunk tốt nhất mỗi CV; `deleteResume`/`deleteJobDescription` thay `deleteDocument`. `formula-version` v3 → v4. CV chưa reindex vẫn có điểm từ vector cả-CV (coi như một chunk) thay vì N/A, vì kết quả match đã lưu không được tính lại. Chunk `HEADER` (tên, liên hệ) không tính vào điểm, trừ khi CV chỉ có chunk đó (nếu không, CV ngắn có tiêu đề bị kéo điểm xuống so với CV không tiêu đề).
  - Docs: SPEC §6, §7.3; `CLAUDE.md` (chunk, formula v4).
- Kiểm tra: `./mvnw test` toàn bộ qua (thêm 9 test chunker + 5 test vector store). Xóa theo filter trên Redis: xác nhận qua bytecode `RedisVectorStore.doDelete` (giới hạn 1000 key), chưa chạy với Redis thật (xem checklist).
- Cần làm sau khi merge: chạy reindex (ADMIN) trước khi match. Lưu ý: điểm semantic theo chunk phân bố khác điểm cả-CV nên có thể lệch vài điểm; hiệu chỉnh lại khi có A1 (G10–G12).

### 2026-11-18: merge U8 vào main, G93 (F20 khóa actuator)

- Thời gian: ước lượng ~20 phút / thực tế ~15 phút.
- Git: `feat/ui-rebuild` (U8 + biểu đồ cột) merge `--no-ff` vào `main` (`4e3d9fe`) và push. Thử đổi thẻ thống kê sang biểu đồ đường rồi trả lại biểu đồ cột theo yêu cầu (`5c36bb6` + revert `0436d8d`, không đổi gì so với U8).
- Đã làm: `SecurityConfig` bỏ `/actuator/**` khỏi danh sách công khai; chỉ `/actuator/health` (và `/health/**`) công khai, mọi `/actuator/**` khác cần ADMIN. `application.yml`: `show-details` và `show-components` từ `always` thành `when-authorized`, `roles: ADMIN` (người ngoài chỉ thấy `{"status":"UP"}`). Thêm `ActuatorSecurityTest` (5 test: health công khai không chi tiết, ADMIN thấy chi tiết, metrics/info 401 khi chưa đăng nhập, 403 với CANDIDATE/RECRUITER, 200 với ADMIN). `CLAUDE.md` cập nhật mục AI metrics.
- Kiểm tra: `./mvnw test` toàn bộ qua.
- Lưu ý: ai đang dùng `/actuator/metrics` (ví dụ xem số token Gemini) cần đăng nhập ADMIN và gửi Bearer token.

### 2026-11-18: merge U6i–U6k vào main, U8 (dọn dẹp)

- Thời gian: ước lượng ~30 phút / thực tế ~25 phút.
- Git: `feat/ui-rebuild` (U6i, U6j, U6k) merge `--no-ff` vào `main` (`6a2ddbe`) và push.
- Đã làm:
  - Xóa `common/{ConfirmModal,EmptyState,Skeleton,Portal,LanguageSwitcher}.tsx` (không còn ai dùng); `LoadMoreButton` dùng `ui/Button`, `PageFallback` và màn chờ của `ProtectedRoute` dùng token (chuỗi "Verifying session..." chuyển vào i18n `ui.verifyingSession`).
  - Xóa 193 khóa i18n không còn dùng ở cả `en.ts` và `vi.ts` (script đối chiếu `section.key` với toàn bộ `src`; giữ tay 4 khóa `matchResult.level*` truy cập động). `tsc` xác nhận không còn tham chiếu.
  - Rà lại: không còn mã màu hex (ngoài `ui/Logo`), bảng màu Tailwind cũ, `text-[..px]`, blur hay `outline-none` trong `src`. Mobile: không có lưới cố định nhiều cột, bảng rộng nằm trong khung cuộn ngang của `ui/Table`.
  - `CLAUDE.md`: cập nhật mục UI (bỏ "đang làm", ghi quy ước biểu đồ và key React Query).
- Kiểm tra: `npm run build` + lint (cả frontend còn 2 cảnh báo cũ). Chưa xem giao diện bằng mắt, kể cả trên điện thoại.

### 2026-11-18: merge U6h vào main, U6i + U6j + U6k (chi tiết phiên, Kho ứng viên)

- Thời gian: ước lượng ~135 phút / thực tế ~75 phút.
- Git: `feat/ui-rebuild` (U6h) merge `--no-ff` vào `main` (`64b83f3`) và push.
- Đã làm:
  - U6i: đầu trang chi tiết phiên dùng `PageHeader` (quay lại, badge trạng thái, xem nhanh JD, tải CV, import, xuất CSV có vòng xoay thay cho 2 toast); công tắc ẩn danh là `Toggle` kèm mô tả; thanh tiến độ batch có `progressbar`. 4 ô số liệu; thẻ thống kê `ScreeningAnalyticsCard` làm lại: biểu đồ cột (thay vùng/area cho dữ liệu nhóm), 3 góc nhìn (khoảng điểm, thành phần điểm, quyết định), màu từ token, bảng ẩn cho trình đọc màn hình, ghi rõ "tính trên N ứng viên ở trang này" (trước đây ghi như cả phiên). Bỏ góc nhìn "dòng thời gian" và đường cong 10 khoảng (trùng với khoảng điểm). Bảng xếp hạng dùng `ui/Table` + `Tabs` (số đếm theo quyết định) + `Input`/`Select`; shortlist/reject có `aria-pressed`. Sửa: CV phân tích lỗi trước đây hiện nhãn "Đã loại", nay là "Lỗi".
  - U6j: ngăn kéo ứng viên chuyển sang `ui/Drawer`, nội dung CV dùng chung `ResumeSections` (U6b) nên xóa `detail/formatExperience.ts`. Đổi quyết định / lưu ghi chú trả về đúng/sai để ngăn kéo báo tại chỗ (không toast khi hộp thoại đang mở); bảng xếp hạng vẫn toast khi lỗi. Khung upload hàng loạt dùng `Card` + vùng chọn có nhãn, lỗi quá 50 file hiện dưới vùng chọn. `ImportTalentModal` sang `ui/Modal` + React Query, checkbox thật, lỗi trong hộp thoại, import xong mới toast. Chuỗi toast tiếng Anh viết cứng chuyển vào i18n (`candidateDrawer`, `screeningDetailPage`, `screeningTable`, `screeningAnalytics`).
  - U6k: Kho ứng viên dựng lại trên `ui` + `useInfiniteQuery` (`['talentPool', query, skill]`): tìm ngữ nghĩa, chip kỹ năng `aria-pressed`, tab kinh nghiệm, thẻ ứng viên có checkbox thật; xóa 1 CV / xóa nhiều qua `ConfirmDialog` (dùng `allSettled`, báo số CV xóa lỗi); thanh thao tác khi chọn dùng token; hộp "Thêm vào phiên" sang `ui/Modal` (radio, lỗi tại chỗ, toast kèm nút mở phiên sau khi đóng). Bỏ xác nhận xóa dạng chip trong thẻ.
- File chính: `pages/{ScreeningDetailPage,TalentPoolPage}.tsx`, `components/Screening/{ImportTalentModal,detail/*}.tsx`, `components/Analytics/ScreeningAnalyticsCard.tsx`.
- Kiểm tra: `npm run build` + lint sạch (còn 2 cảnh báo `set-state-in-effect` cũ ở effect tải dữ liệu của `ScreeningDetailPage`). Chưa xem giao diện bằng mắt.
- Còn lại / lưu ý: U8. Số liệu trung bình/điểm cao nhất và thống kê của phiên chỉ tính trên trang hiện tại (15 ứng viên) vì backend chưa trả thống kê cả phiên; nếu cần số cho cả phiên thì cần một endpoint thống kê (mục riêng).

### 2026-11-18: merge U6g vào main, U6h (Lọc hồ sơ: danh sách + tạo phiên)

- Thời gian: ước lượng ~45 phút / thực tế ~30 phút.
- Git: `feat/ui-rebuild` (U6g) merge `--no-ff` vào `main` (`acadf9e`) và push.
- Đã làm:
  - Danh sách phiên dựng lại trên `ui` + React Query (`['screenings','mine']`): 4 ô số liệu, tìm kiếm + tab trạng thái có số đếm, thẻ phiên (badge trạng thái, ẩn danh, số CV theo quyết định), xuất CSV, xóa qua `ConfirmDialog`. Còn phiên `PENDING` thì tự làm mới 5 giây/lần. Bỏ toast "Đang tạo CSV…/Đã tải".
  - Tạo phiên: 2 thẻ bước, tab JD mẫu / JD của tôi / dán JD (radio thật), lỗi hiện dưới từng ô thay vì toast. Sửa: `?jdId=` (nút Screening trên Tin tuyển dụng) trước đây bị bỏ qua, nay chọn sẵn JD đó ở tab "JD của tôi".
  - `ScreeningStatusBadge` chuyển sang `Badge` (trang chi tiết dùng chung).
- File chính: `pages/{ScreeningsPage,NewScreeningPage}.tsx`, `components/Screening/ScreeningStatusBadge.tsx`.
- Kiểm tra: `npm run build` + lint sạch. Chưa xem giao diện bằng mắt.
- Lưu ý: build có cảnh báo "chunk > 500 kB": rolldown gộp chunk `services` (225 kB) vào `index` (298 kB) sau thay đổi này; tổng dung lượng không đổi, cả hai vốn tải ngay từ đầu. Không làm CI fail; nếu muốn hết cảnh báo thì chỉnh `codeSplitting`/`chunkSizeWarningLimit` ở một mục riêng.

### 2026-11-18: merge U6e + U6f vào main, U6g (Tin tuyển dụng)

- Thời gian: ước lượng ~45 phút / thực tế ~30 phút.
- Git: `feat/ui-rebuild` (U6e, U6f) merge `--no-ff` vào `main` (`7df1c3d`) và push.
- Đã làm:
  - Trang Tin tuyển dụng dựng lại trên `ui` + React Query (`['jds','mine']`): 3 ô số liệu (đang mở/tổng, ứng viên, JD mẫu), tìm kiếm + tab nguồn (Tất cả / Tự tạo / Mẫu, có số đếm), thẻ JD giống trang Việc làm; đóng/mở tuyển là nút riêng (trước là badge bấm được), xóa qua `ConfirmDialog`. Hộp thoại tạo JD: JD mẫu (radio) hoặc dán nội dung, tiến độ và lỗi trong hộp thoại, tạo xong mới đóng rồi toast. Chuỗi viết cứng chuyển vào i18n (`jobOpenings`).
  - `JdApplicantsModal` thành `Drawer` bên phải (dùng chung cho Tin tuyển dụng và Việc làm của recruiter): gộp 2 nút "Xem PDF" + "Phân tích AI" thành "Xem CV" (modal xem CV đã có tab AI), xóa hồ sơ qua `ConfirmDialog`, lỗi hiện trong ngăn kéo; xóa xong làm mới số ứng viên trên thẻ.
- File chính: `pages/JobOpeningsPage.tsx`, `components/JD/JdApplicantsModal.tsx`.
- Kiểm tra: `npm run build` + lint sạch. Chưa xem giao diện bằng mắt.

### 2026-11-18: merge UI rebuild vào main, dọn nhánh, U6e + U6f

- Thời gian: ước lượng ~90 phút / thực tế ~50 phút (thêm ~5 phút merge + dọn nhánh).
- Git: `feat/ui-rebuild` (U1–U6d) merge `--no-ff` vào `main` (`cc46d1c`) và push. Xóa 8 nhánh đã nằm trọn trong `main` (local + GitHub): `docs/status-after-merge`, `feat/fit-report`, `feat/metrics-async-jd`, `feat/redis-cache-reindex`, `feat/skill-evidence`, `feat/talent-pool-upload`, `feat/vector-blind-history`, `fix/access-control-hardening`.
- Đã làm:
  - U6e: `WhatIfSimulator`, `ScoreHistoryCard`, `AiExplanationCard` dựng trên `Card` + `Badge` + `Button`. Biểu đồ lịch sử điểm lấy màu từ biến CSS token (không còn hex), nét 2px, kèm bảng ẩn cho trình đọc màn hình.
  - U6f: hộp thoại `NewMatchDialog` thay trang `/new-match` (đã xóa `NewMatchPage.tsx`): chọn CV sẵn sàng (radio), chọn JD mẫu hoặc dán nội dung; mở từ thẻ CV thì chọn sẵn CV, từ thẻ việc làm thì dùng luôn JD đó (trước đây `?jdId=` bị bỏ qua). Tiến độ và lỗi hiện trong hộp thoại, xong thì chuyển sang trang kết quả rồi mới toast. Bỏ mục "So khớp mới" khỏi menu ứng viên; `/new-match` chuyển hướng `/history?new=1` (mở hộp thoại). Trang lịch sử match dựng lại trên `ui` + `useInfiniteQuery`.
  - Bỏ tab "Nhập URL": tab này không đọc trang thật mà tự sinh một JD mẫu giả từ tên miền.
- File chính: `components/Match/{WhatIfSimulator,ScoreHistoryCard,AiExplanationCard,NewMatchDialog}.tsx`, `pages/{MatchHistoryPage,MatchResultPage,MyResumePage,ExploreJobsPage}.tsx`, `routes/AppRoutes.tsx`, `layouts/navigation.ts`.
- Kiểm tra: `npm run build` + lint sạch (cảnh báo còn lại thuộc trang cũ). Chưa xem giao diện bằng mắt.
- Còn lại / lưu ý: chuỗi i18n `newMatch.*` (URL, modalStep…) và `nav.newMatch` không còn dùng, để U8 dọn.

### 2026-11-18: U6b + U6d (modal CV, kết quả match phần 1)

- Thời gian: ước lượng ~90 phút / thực tế ~45 phút.
- Đã làm:
  - U6b: `ParsedResumeModal` và `ResumePdfPreviewModal` dựng lại trên `ui/Modal` + `Tabs`, dùng chung phần mới: `useResumeFile` (blob PDF, thu hồi URL khi đóng/đổi CV), `ResumePdfPane` (đang tải / lỗi kèm mở tab mới + tải xuống / iframe), `ResumeSections` (số liệu, nhóm kỹ năng, kinh nghiệm, dự án, học vấn). Props giữ nguyên. Chuỗi viết cứng chuyển vào i18n (`resumeView`). Nút Xóa trong modal giờ chỉ báo lên trang gọi: CV của tôi trước đây bị hỏi xác nhận 2 lần, Kho ứng viên trước đây xóa không hỏi lại; nay cả hai đóng modal rồi mở `ConfirmDialog`.
  - U6d: `ScoreCircle` (nhãn mức khớp có i18n, `role="img"`), `ScoreBreakdownBars` (`progressbar`, "không áp dụng" giữ nguyên), `SkillsComparisonColumns` (3 cột thẻ, chip bấm xem bằng chứng có `aria-pressed`, tự xác nhận skill thiếu) theo token mới. Trang kết quả match: `PageHeader` + nút quay lại, skeleton, trạng thái không tìm thấy, thẻ điểm + breakdown, hộp xác nhận xóa `ConfirmDialog` (lỗi xóa đóng hộp rồi mới toast).
- File chính: `components/Resume/{ParsedResumeModal,ResumePdfPreviewModal,ResumeFileViewer,ResumeSections,useResumeFile}`, `components/Match/{ScoreCircle,ScoreBreakdownBars,SkillsComparisonColumns}.tsx`, `pages/MatchResultPage.tsx`, `pages/TalentPoolPage.tsx` (chỉ thêm hộp xác nhận).
- Kiểm tra: `npm run build` + lint sạch (cảnh báo còn lại thuộc trang cũ). Chưa xem giao diện bằng mắt.
- Còn lại / lưu ý: What-If, lịch sử điểm, giải thích AI là U6e. Các component điểm/skill cũng hiện trong `CandidateDetailDrawer` và `FitReportCard` nên hai chỗ đó đổi theo.

### 2026-11-18: U6a + U6c (CV của tôi, Việc làm)

- Thời gian: ước lượng ~90 phút / thực tế ~55 phút.
- Đã làm:
  - U6a: trang CV của tôi có 3 ô số liệu (CV sẵn sàng, điểm cao nhất, số lần ứng tuyển), thẻ CV có badge trạng thái, kỹ năng, nhãn "Bản mới của…", nút So khớp / Xem phân tích / Tải bản mới / Xóa (hộp xác nhận), khối 5 match gần nhất. Modal tải 1 CV và tải nhiều CV dựng lại trên `ui/Modal`, lỗi và kết quả hiện trong hộp thoại.
  - U6c: trang Việc làm có 3 ô số liệu, thanh lọc (tìm kiếm, kinh nghiệm, chip kỹ năng, xóa bộ lọc), tab Tất cả / Đã ứng tuyển cho ứng viên, thẻ việc làm mới; rút hồ sơ qua hộp xác nhận; recruiter vẫn xem ứng viên và đóng/mở tuyển. Chi tiết JD (dùng chung cho Vị trí tuyển dụng, Screening) và Ứng tuyển dựng lại trên `ui/Modal` + React Query; chọn CV là radio thật, CV chưa phân tích xong có badge, Fit Report và lỗi hiện trong hộp thoại, nộp xong mới toast. Chuỗi viết cứng `lang === 'vi'` chuyển vào i18n (`applyModal`, `exploreJobsPage`, `jdModal`).
- File chính: `pages/MyResumePage.tsx`, `pages/ExploreJobsPage.tsx`, `components/Resume/{ResumeUploadModal,BulkResumeUploadModal}.tsx`, `components/JD/{JobDescriptionModal,ApplyJobModal}.tsx`, `components/Match/FitReportCard.tsx` (chỉ khung ngoài).
- Kiểm tra: `npm run build` + lint sạch (cảnh báo còn lại thuộc trang cũ). Chưa xem giao diện bằng mắt.
- Còn lại / lưu ý: `JdApplicantsModal` (danh sách ứng viên của recruiter) và phần điểm/breakdown/skill bên trong Fit Report vẫn giao diện cũ, làm ở U6d và nhóm trang recruiter.

### 2026-11-18: Logo mới (phương án G, "đôi mắt")

- Thời gian: ~15 phút (ngoài backlog, bạn yêu cầu trực tiếp).
- Đã làm: `ui/Logo` dạng đầy đủ (chữ "scr" + đôi mắt thay "ee" + "nly") và dạng thu gọn (đôi mắt trong ô vuông), mỗi dạng có bản nền sáng/nền đậm, `aria-label="Screenly"`. Dùng ở sidebar (thu gọn thì hiện dạng mark), thanh trên mobile, trang đăng nhập/đăng ký. Thay favicon mặc định của Vite (tia sét tím) bằng mark đôi mắt.
- Kiểm tra: `npm run build` + lint sạch. Các phương án A–G nằm trong mockup (khung "Phương án logo").

### 2026-11-18: U4 + U5 (đăng nhập, đăng ký, cài đặt)

- Thời gian: ước lượng ~60 phút / thực tế ~40 phút.
- Đã làm:
  - U4: `AuthShell` chia đôi màn hình (khối xanh rêu giới thiệu 3 điểm mạnh thật, ẩn trên mobile; form rộng bên phải, VI/EN). Đăng nhập/Đăng ký dùng `Input`, `PasswordInput` (nút hiện/ẩn có nhãn), `Button`; chọn vai trò là radio thật. Nút đăng nhập demo chỉ có khi `npm run dev`. Sửa luôn chỗ cũ gọi `navigate()` trong lúc render (đổi sang `<Navigate>`).
  - U5: Cài đặt có menu con (Hồ sơ / Bảo mật / Tùy chọn), mục đang mở nằm trên URL (`?tab=security`). Lỗi form hiện ngay dưới ô thay vì toast; thông báo lỗi trước đây viết cứng `lang === 'vi' ? …` đã chuyển vào i18n. Bỏ 2 công tắc thông báo email giả và khung số liệu (một số bị gán cứng = 1). "Đăng xuất khỏi tất cả thiết bị" đổi thành "Đăng xuất khỏi thiết bị này" vì nó chỉ đăng xuất phiên hiện tại.
- Kiểm tra: `npm run build` + lint sạch. Chưa xem giao diện bằng mắt.
- Còn lại / lưu ý: chuỗi i18n cũ không còn dùng (thông báo email, thẻ kính đăng nhập…) để U8 dọn.

### 2026-11-18: U1 + U2a + U2b + U3 (nền tảng giao diện mới)

- Thời gian: ước lượng ~150 phút / thực tế ~70 phút.
- Đã làm:
  - U1: token trong `index.css` `@theme` (thang matcha `brand-50..900`, nền/chữ/viền, màu trạng thái, bo góc `chip/control/card`, cỡ `text-title`); nền app phẳng; bật lại focus bàn phím (`:focus-visible`) cho khung mới và `src/ui`; trang cũ còn 30 chỗ `outline-none` trong 13 file, sửa dần ở U6.
  - U2a: `src/ui` gồm Button, IconButton, Field, Input, Textarea, Select, Toggle; nhãn/gợi ý/lỗi gắn đúng `htmlFor`, `aria-invalid`, `aria-describedby`; dùng được với react-hook-form.
  - U2b: Card, Badge, Tabs (phím mũi tên), Modal và Drawer trên `<dialog>` gốc (khóa focus, Esc, nền bị chặn), ConfirmDialog, Table, PageHeader, EmptyState, Skeleton, Avatar.
  - U3: `MainLayout` mới (bỏ khung kính/nền mờ, rộng hết màn hình), `Sidebar` dùng chung có icon cho mọi mục và thu gọn được (nhớ trong localStorage), `Topbar` có VI/EN và menu tài khoản, mobile mở menu dạng ngăn kéo; menu theo U7 trong `layouts/navigation.ts` (recruiter giữ "Khám phá việc làm").
- Kiểm tra: `npm run build` + `npm run lint` sạch sau mỗi nhóm. Chưa xem giao diện bằng mắt (không có trình duyệt trong phiên).
- Còn lại / lưu ý: các trang bên trong vẫn là giao diện cũ cho tới nhóm U6 tương ứng; trang đăng nhập vẫn cũ tới U4. "So khớp mới" còn trong menu ứng viên tới U6f.

### 2026-11-17: G46 + G31 + G32 (metrics AI, tạo JD chạy nền, project relevance theo id skill)

- Thời gian: ước lượng ~105 phút / thực tế ~60 phút.
- Đã làm:
  - G46 (A9): `AiMetrics` ghi `screenly.ai.call` (độ trễ theo operation + outcome, tính cả retry), `screenly.ai.retries`, `screenly.ai.tokens` (input/output từ usage của Gemini), `screenly.ai.embedding.query` (hit/miss cache P2).
  - G31 (P3a): `POST /api/jds/submit` trả 202 `{taskId}`; `JdSubmissionService` gọi LLM ở nền qua `createJobDescriptionAs`. Task `PARSE_JD` bắt đầu với `refId = 0`, có id JD khi DONE; retry task này bị từ chối (text JD không được lưu).
  - G32 (P3b): `jdService.createJobDescription` ở FE dùng submit → poll → tải JD cho JD từ text; JD mẫu vẫn đồng bộ; các trang gọi không phải sửa. (F2): project relevance khớp bằng id skill (`SkillService.resolveSkillIds`, chỉ đọc) hoặc tên trùng chính xác; bỏ so chuỗi con. Bump `formula-version` v2 → v3.
- Kiểm tra: `mvnw clean test` 243/243; `npm run build` + lint OK. Chạy thật: submit trả về ~150 ms (trước đây chờ LLM 3–5 s), task DONE với `refId` = id JD, retry PARSE_JD báo lỗi rõ; match mới lưu `v3`; `/actuator/metrics` có 4 lời gọi AI, 4832 token, 1 embedding miss. Đã xóa JD/match test.
- Còn lại / lưu ý:
  - `/actuator/**` đang công khai trong `SecurityConfig` (có từ trước): ai cũng xem được metrics. Nên giới hạn khi deploy.
  - CV upload qua backend cũ (model embedding cũ) chưa có vector: gọi reindex.

### 2026-11-17: G92 (N13 tải nhiều CV vào Kho ứng viên)

- Thời gian: ước lượng ~35 phút / thực tế ~20 phút.
- Đã làm: nút "Tải CV lên" trên trang Kho ứng viên mở `BulkResumeUploadModal`: chọn/kéo thả nhiều PDF/DOCX (≤ 5MB, tối đa 10 file mỗi lượt vì rate limit upload 10 lần/phút), upload lần lượt, chờ AI phân tích song song, mỗi file có trạng thái riêng (đang chờ / đang tải / AI đang phân tích / xong / lỗi kèm lý do). Xong thì tải lại danh sách. i18n en + vi. Backend không đổi (recruiter đã được phép `POST /api/resumes`).
- Kiểm tra: `npm run build` + lint OK (không lỗi mới). Chạy thật: `recruiter@screenly.ai` upload 2 CV → cả 2 READY, Kho ứng viên từ 1 lên 3, file nằm ở `uploads/` gốc (đã xóa CV test). Giao diện chưa xem bằng mắt.
- Còn lại / lưu ý: muốn hơn 10 file mỗi lượt thì phải nới rate limit `resume.upload` hoặc dùng batch screening.

### 2026-11-17: G90 + G07 + G08 (Redis thật sự chạy, index lại, dùng lại vector JD)

- Thời gian: ước lượng ~95 phút / thực tế ~50 phút.
- Đã làm:
  - G90 (F18): bean Redis chuyển sang `ScreenlyRedisAutoConfiguration` (chạy sau `DataRedisAutoConfiguration`). Phát hiện thêm: rate limiter gửi tham số Lua dạng JSON nên `tonumber()` = nil, mọi request được cho qua; đổi sang `StringRedisTemplate`. Test config loại trừ đúng tên class Redis của Boot 4.
  - G07 (P1b): tạo JD gọi LLM ngoài transaction, lưu JD + skill trong `TransactionTemplate` ngắn, index vector sau commit; có test kiểm tra. (F1c): `POST /api/admin/vector-store/reindex` (ADMIN) index lại mọi CV READY + JD, chạy nền, mỗi lúc một lượt, có audit.
  - G08 (P2): `QueryCachingEmbeddingModel` cache vector câu truy vấn (text JD) theo SHA-256, LRU 256; thay luôn `FixedDimensionEmbeddingModel`.
- Kiểm tra: `mvnw clean test` 230/230. Chạy thật với MySQL + Redis: match lần 2 là "Redis CACHE HIT"; gọi match 17 lần trong 60s thì lần 16–17 trả 429; reindex đưa index từ 2 lên 13 tài liệu, match mới có semantic 33; candidate gọi reindex bị 403; tạo JD khi Gemini trả 429 không để lại JD dở dang.
- Còn lại / lưu ý:
  - Chưa tạo JD thành công trên app thật sau P1b vì key trong `backend/.env` hết quota Gemini (429); đã có test tự động.
  - `backend/.env` khác `.env` gốc (xem "Đang làm").
  - Đã tạo tài khoản ADMIN test `admin_e2e@example.com` trong DB dev (qua `ADMIN_EMAIL`/`ADMIN_PASSWORD` lúc boot). Xóa nếu không cần.
  - Match đã lưu với semantic = null không tự tính lại sau reindex; muốn có điểm thì xóa match đó rồi match lại.
  - `ScreeningServiceImpl.createScreening` là `@Transactional` và có thể tạo JD bên trong, nên LLM vẫn chạy trong transaction ở đường đó (ngoài phạm vi P1b).

### 2026-11-17: G91 (F19) + dọn việc tồn đọng

- Thời gian: ước lượng ~30 phút / thực tế ~15 phút.
- Quyết định của bạn: push các nhánh, thêm F18 vào backlog, chặn xem CV khi ẩn danh, sửa CLAUDE.md, xóa `data/resume_*.json`.
- Đã làm:
  - F19: `GET /resumes/{id}` và `/file` trả lỗi cho recruiter khi CV nằm trong screening ẩn danh của chính họ (kể cả CV họ tự upload), qua `BlindScreeningGuard` của module screening. Admin và ứng viên chủ CV không bị ảnh hưởng.
  - F18 (G90) thêm vào backlog, chưa làm.
  - CLAUDE.md: quy tắc AI ghi đúng chat qua OpenAI-compatible, embedding qua Google GenAI; thêm pitfall F18. SPEC §8: thêm `previousResumeId`, `/matches/history`, `/screenings/{id}/blind-mode`, quy tắc F19.
  - Commit xóa `data/resume_1.json`, `data/resume_2.json`.
- Kiểm tra: `mvnw test` 223/223.
- Còn lại / lưu ý: push 3 nhánh (xem "Đang làm").

### 2026-11-17: G27 + G28 (N10 lịch sử điểm theo phiên bản CV)

- Thời gian: ước lượng ~70 phút / thực tế ~45 phút.
- Quyết định của bạn: phiên bản CV = upload kèm CV cũ (`previous_resume_id`), tự match lại tối đa 10 JD.
- Đã làm:
  - G27: V9 `resumes.previous_resume_id` (FK, SET NULL khi xóa bản cũ). `POST /resumes` nhận `previousResumeId` (chỉ CV của chính mình). CV mới READY thì `ResumeVersionReadyEvent` match lại nền với tối đa `screenly.matching.rematch-limit` (10) JD gần nhất của bản cũ, tuần tự, ngoài transaction. `GET /api/matches/history?resumeId=` trả chuỗi phiên bản + điểm theo từng JD.
  - G28: modal upload có ô "Đây là bản mới của"; `ScoreHistoryCard` (recharts) trong trang kết quả match, hiện "v1: 66 → v2: 85 (+19)".
- File chính: `ScoreHistoryServiceImpl`, `ResumeVersionRematchListener`, `ResumeServiceImpl.getVersionChain`, `V9__resume_previous_version.sql`, `ScoreHistoryCard.tsx`, `ResumeUploadModal.tsx`.
- Kiểm tra: `mvnw test` 222/222; chạy thật trên MySQL + Gemini: V9 OK, v1 66 → v2 85 tự match lại, `previousResumeId` của người khác bị từ chối; `npm run build` + lint OK. Giao diện chưa xem bằng mắt (chỉ build/type check).
- Còn lại / lưu ý (cần bạn quyết định):
  - `RedisConfig` dùng `@ConditionalOnBean(RedisConnectionFactory)` nên cache match và rate limit Redis chưa từng chạy (đang dùng cache RAM). Có thêm thành mục backlog không?
  - Chế độ ẩn danh chưa chặn recruiter gọi thẳng `GET /resumes/{id}` và `/file`.
  - CLAUDE.md mục "Project rules" vẫn ghi mọi kết nối Gemini qua endpoint OpenAI-compatible; từ G05 embedding đi qua Google GenAI. Có sửa không?
  - `data/resume_1.json`, `data/resume_2.json` bị xóa trên đĩa (không phải Claude xóa), chưa commit.
  - Push 3 nhánh / mở PR khi bạn đồng ý.

### 2026-11-17: G03 + G05 + G25 + G26

- Thời gian: ước lượng ~180 phút / thực tế ~75 phút (G27, G28 chưa làm).
- Đã làm:
  - G03: thêm `spring-boot-starter-flyway`. Boot 4 tách autoconfig nên trước đây V1–V7 chưa từng chạy, từ điển skill V2 chưa nạp (211 skill đều UNMAPPED). Đã drop và tạo lại `screenly_db` (bạn đồng ý). `ddl-auto: validate`. Model: chat `gemini-2.5-flash`, embedding `gemini-embedding-001` 768 chiều (`text-embedding-004` trả 404). Temperature 0 cho extraction, 0.3 cho explanation (`explainJson`). Mặc định `json_schema`, đã thử với Gemini thật.
  - G05: `RedisVectorStore` tự cấu hình (filter `resumeId`, fallback RAM khi Redis tắt). Trước đây không có VectorStore nào vì `@ConditionalOnBean` luôn sai. Embedding chuyển sang Spring AI Google GenAI (endpoint OpenAI-compatible bỏ `index: 0`), SPEC §0 đã sửa. Quy score Redis `(1+cos)/2` về cos.
  - G25/G26: `blind_mode` (V8), `PATCH /screenings/{id}/blind-mode` + audit, che tên/email/file/trường/text CV và che trong evidence/summary; FE công tắc + "Ứng viên #id".
- Kiểm tra: `mvnw test` 213/213; boot thật trên MySQL 9.0 + Redis: Flyway V1–V8 OK, semantic có điểm, còn sau restart; `npm run build` + lint OK (không lỗi).
- Còn lại / lưu ý:
  - `.env` của bạn: đổi `EMBEDDING_MODEL=gemini-embedding-001` (đang là `text-embedding-004`).
  - Vấn đề ngoài phạm vi: `RedisConfig` dùng `@ConditionalOnBean(RedisConnectionFactory)` nên cache/rate limit Redis chưa bao giờ chạy (cùng lỗi với VectorStore). Chế độ ẩn danh chưa chặn `GET /resumes/{id}` và `/file` cho recruiter.
  - `data/resume_1.json`, `data/resume_2.json` bị xóa trên đĩa (không phải mình xóa), chưa commit.

### 2026-11-17: Hạ tầng local (Docker chỉ chạy Redis)

- Thời gian: không tính vào backlog (việc hạ tầng).
- Đã làm:
  - `docker-compose.yml` chuyển sang image `redis/redis-stack`, bỏ mount `data/init.sql` (một phần F9).
  - Comment khối MySQL lại, vì cổng 3306 đã bị MySQL90 của Windows chiếm.
  - CLAUDE.md ghi lại cách chạy hạ tầng mới.
- Kiểm tra: `docker compose config -q` hợp lệ; `screenly-redis` đang healthy.
- Còn lại / lưu ý:
  - `.env`: `DB_*` phải khớp với tài khoản MySQL trên Windows.
  - Điền `GEMINI_API_KEY` (để trống sẽ ghi đè `LLM_API_KEY`).
  - Đổi `JWT_SECRET`.

### 2026-11-17: G22 + G23 (N8 Fit Report)

- Thời gian: ước lượng ~90 phút / thực tế ~10 phút.
- Branch: `feat/fit-report`, tạo từ `feat/skill-evidence` (PR #3 chưa merge) vì Fit Report dùng lại phần hiển thị bằng chứng.
- **G22 (N8a, backend):**
  - Apply phát `JobApplicationSubmittedEvent`. Module matching lắng nghe (sau commit, chạy async) để chắc chắn đã có match cho cặp (CV, JD); nếu CV chưa READY thì bỏ qua.
  - Dùng event thay vì gọi thẳng, vì `matching → JobDescriptionService` đã tồn tại; gọi ngược `jd → MatchingService` sẽ tạo vòng phụ thuộc bean.
  - `FitReportService.latestByResume` trả về `FitSummary` (matchId, điểm, điểm nếu tính skill tự xác nhận, số skill khớp, skill còn thiếu, skill tự xác nhận) từ match **mới nhất** của mỗi CV.
  - `GET /jds/{id}/applications` và `/my-applications` có thêm trường `fit`. Việc ghép Fit được làm ở controller, sau khi service đã kiểm tra quyền.
  - Recruiter xem báo cáo đầy đủ qua `GET /matches/{id}`. Quyền này đã có từ F4: chủ JD được xem khi CV đã apply vào JD đó.
  - Dọn FQN trong `JobDescriptionController`.
- **G23 (N8b, frontend):**
  - Component `FitReportCard`: điểm, breakdown, các cột skill kèm bằng chứng và skill tự xác nhận.
  - Modal apply có nút "Xem Fit Report", gọi đúng API match thông thường. Kết quả được lưu, nên recruiter thấy **đúng con số** ứng viên đã thấy. Nếu CV chưa parse xong thì hiện thông báo riêng (đọc message thật của backend thay vì message chung của axios).
  - Danh sách ứng viên của recruiter: chip điểm bên cạnh tên, số skill khớp, tối đa 3 skill còn thiếu, skill tự xác nhận, và nút mở Fit Report đầy đủ.
- Kiểm tra:
  - `./mvnw clean test` cho **208 test, 0 lỗi**. Context Spring khởi động được, chứng tỏ không có vòng phụ thuộc. Test mới: 4 `FitReportServiceTest`, 1 `JobDescriptionServiceTest` (apply phát event, kiểm tra bằng `@RecordApplicationEvents`).
  - `npm run build` OK, lint vẫn 22 warning như trước.
  - ⚠️ Chưa click thử trên trình duyệt.
- Commit: `17c9074` (backend G22), `32e9a92` (frontend G23).
- Lưu ý: hồ sơ ứng tuyển cũ (apply trước khi có tính năng này) chỉ có Fit khi CV đó đã từng được match với JD. Nếu chưa, danh sách hiện "Fit Report đang được tạo" cho tới khi có match.

### 2026-11-17: G19 + G20 + G21 + G24 (bằng chứng cho từng skill, giải thích dựa trên bằng chứng)

- Thời gian: ước lượng ~180 phút / thực tế ~25 phút (bị ngắt giữa chừng vì hết quota, sau đó làm tiếp từ bước commit frontend).
- Branch: `feat/skill-evidence` (tạo từ `main` sau khi merge PR #2).
- **G19 (N9a):**
  - Prompt parse CV yêu cầu thêm `skillEvidence` cho mỗi skill: đoạn trích **nguyên văn** (tối đa 160 ký tự) và nguồn (WORK, PROJECT, SKILLS hoặc OTHER).
  - `SkillEvidenceVerifier` chỉ giữ đoạn trích thật sự có trong text CV. Trước khi so khớp, cả hai bên được chuẩn hóa khoảng trắng, hoa/thường, Unicode, dấu nháy cong và gạch ngang. Đoạn bị diễn đạt lại hoặc bịa đều bị loại. Giới hạn 2 đoạn mỗi skill và 80 đoạn mỗi CV.
  - `ResumeStructuredData` có thêm trường `skillEvidence`, kèm một constructor cũ (9 tham số) để code và test hiện có không phải sửa.
- **G20 (N9b):**
  - `SkillEvidenceResolver` gán độ mạnh `WORK > PROJECT > LISTED` cho từng skill khớp hoàn toàn và khớp một phần. Với khớp một phần, bằng chứng lấy từ skill liên quan mà ứng viên có.
  - Tên skill được so khớp qua tên chuẩn, alias và fuzzy, chỉ đọc. Thêm `SkillService.getAliasesBySkillIds`.
  - Kết quả lưu vào `breakdown.evidence` và trả về qua `MatchResponse.skillEvidence`. **Không đổi điểm.**
- **G24 (A7):**
  - Tách `SkillImpactCalculator`, dùng chung cho What-If Simulator và lời giải thích AI.
  - Prompt giải thích nhận thêm bằng chứng (đặt trong khối dữ liệu không tin cậy, vì đoạn trích lấy từ CV) và danh sách skill còn thiếu xếp theo mức ảnh hưởng tới điểm, cố ý không kèm số điểm.
  - System prompt có thêm quy tắc: chỉ nói skill "đã dùng trong công việc/dự án" khi độ mạnh xác nhận điều đó; với skill LISTED thì gợi ý viết thêm một dòng CV cụ thể; ưu tiên gợi ý cho các skill có ảnh hưởng lớn nhất.
- **G21 (N9c):**
  - Chip skill ở cột Khớp có biểu tượng độ mạnh (💼 công việc, 🧩 dự án, 📋 chỉ liệt kê). Bấm vào chip thì mở ô hiện đoạn trích nguyên văn từ CV, kèm chú thích.
  - Dùng ở cả trang Match Result lẫn modal ứng viên của recruiter. Match cũ chưa có bằng chứng vẫn hiển thị như trước.
- Kiểm tra:
  - `./mvnw clean test` cho **202 test, 0 lỗi**, cộng 1 test tích hợp mới trong `MatchingServiceTest` (bằng chứng được lưu và đọc lại).
  - Test mới: 4 `SkillEvidenceVerifierTest` (giữ đoạn đúng nguyên văn, loại đoạn diễn đạt lại hoặc bịa, giới hạn, nguồn lạ), 2 `SkillEvidenceResolverTest` (WORK/PROJECT/LISTED, alias, khớp một phần), 1 `MatchExplanationServiceTest` (prompt có thứ tự ưu tiên, đoạn trích nằm trong khối không tin cậy, không có số điểm).
  - `npm run build` OK, lint vẫn 22 warning như trước.
  - ⚠️ Chưa chạy với Gemini thật, nên chưa đo được tỉ lệ đoạn trích LLM trả về qua được bước kiểm tra. Chưa click thử giao diện.
- Commit: `4d35938` (backend G19/G20/G24), `78679ff` (frontend G21).
- Lưu ý: CV đã parse trước đây chưa có `skillEvidence`. Với những CV đó, độ mạnh dựa vào `technologies` và không có đoạn trích; upload lại CV thì sẽ có.

### 2026-11-16: G47 + G48 (tách ScreeningDetailPage, React Query, memo)

- Thời gian: ước lượng ~90 phút / thực tế ~10 phút.
- **G47 (P7a):**
  - Tách 4 khối thành component trong `components/Screening/detail/`: `BatchUploadPanel`, `ScreeningKpiSection`, `CandidateRankingTable`, `CandidateDetailDrawer`.
  - JSX được chép nguyên văn. Đã kiểm tra bằng script: toàn bộ 1.002 dòng JSX gốc có mặt y nguyên trong các component mới. State và handler vẫn nằm ở trang.
  - `formatExperience` chuyển thành helper có kiểu (`Translations` thay cho `any`).
  - `ScreeningDetailPage`: **1.575 → 598 dòng**.
- **G48 (P7b):**
  - Dựng `QueryClientProvider` (`lib/queryClient.ts`: retry 1 lần, không tự refetch khi focus lại cửa sổ).
  - Hook `useTaskPolling` dùng `refetchInterval`: tự dừng khi task DONE/FAILED, tự hủy khi unmount, gọi `onFinished` đúng một lần. Thay cho `setInterval` viết tay; trạng thái và tiến độ task giờ lấy thẳng từ query.
  - `CandidateRankingTable` và `ScreeningKpiSection` được bọc `React.memo`. Các handler truyền vào dùng `useCallback` (cập nhật decision không còn phụ thuộc `selectedCandidate`), nên gõ ghi chú trong drawer không còn render lại bảng.
- Kiểm tra:
  - `tsc -b` và `npm run build` OK.
  - Lint vẫn 22 warning như trước. Có lúc phát sinh thêm 1 warning (setState trong effect) và đã được xử lý bằng cách đưa `onFinished` vào hook.
  - ⚠️ Chưa click thử trên trình duyệt (cần chạy app).
- Commit: `873d7be` (G47), `cec47a5` (G48).
- Còn lại: `ResumeUploadModal` vẫn dùng `taskService.pollUntilDone`, nên chuyển sang `useTaskPolling` khi có dịp. `CandidateDetailDrawer` vẫn dài 543 dòng, có thể tách tiếp các tab CV nếu cần.

### 2026-11-16: Sửa CI (Maven wrapper)

- Lỗi: CI báo `cannot read distributionUrl property in ./.mvn/wrapper/maven-wrapper.properties`.
- Nguyên nhân: `backend/mvnw` trên repo đã bị format lại (thụt lề toàn bộ), làm dòng `done <"…/maven-wrapper.properties"` tách thành hai dòng. Vì vậy vòng lặp đọc từ stdin, mà stdin trên CI rỗng. Trên máy local vẫn chạy được vì bản `mvnw` đúng nằm trong working tree nhưng chưa được commit.
- Sửa: commit lại bản `mvnw` gốc (Apache Maven Wrapper 3.3.4, xuống dòng kiểu LF). Đã tái hiện lỗi bằng cách chạy bản cũ với stdin rỗng, và xác nhận bản mới chạy được trong cùng điều kiện.
- Commit: `96cf046`. Giữ nguyên các thay đổi chưa commit của bạn: `maven-wrapper.properties` (3.9.8), `ci.yml`, xóa `SKILL.md`.
- Lưu ý: nhánh `main` vẫn còn bản `mvnw` hỏng cho đến khi merge PR này.

### 2026-11-16: G40 + G44 + G36 + G37 (fuzzy skill, chất lượng text CV, audit log)

- Thời gian: ước lượng ~65 phút / thực tế ~10 phút.
- **G40 (A6a):** `SkillFuzzyMatcher` chạy trước khi tạo skill "Unmapped".
  - So sánh trên dạng rút gọn (bỏ hoa/thường, khoảng trắng, `. - _ /`) cộng khoảng cách Levenshtein có giới hạn: tên ≤ 4 ký tự phải trùng chính xác, 5–8 ký tự cho sai 1, dài hơn cho sai 2. Nếu hai skill khác nhau cùng khớp tốt nhất thì không đoán.
  - Không khớp vào skill "Unmapped", để một lỗi chính tả không bị gắn vào lỗi chính tả khác. Từ điển chỉ nạp một lần cho mỗi lượt `normalizeSkills`.
  - Kết quả: `Postgress` → PostgreSQL, `Kubernets` → Kubernetes, `spring-boot` → Spring Boot. `Git` không bị nhầm thành Go, `Javascrip` không bị nhầm thành Java.
- **G44 (A8a):** `ResumeTextQuality` kiểm tra text sau khi Tika đọc file: dưới 150 chữ/số (thường là PDF scan) hoặc hơn 20% ký tự lỗi (font không giải mã được) thì dừng ngay với lỗi `RESUME_TEXT_UNREADABLE` kèm hướng dẫn, **không gọi Gemini**.
- **G36 + G37 (F7):** module mới `audit`.
  - Entity `AuditLog` dùng bảng `audit_logs` có sẵn từ V1.
  - Log được ghi **sau khi transaction commit** (`@TransactionalEventListener AFTER_COMMIT` + `REQUIRES_NEW`): hành động bị rollback thì không có log, và lỗi ghi log không làm hỏng thao tác chính.
  - Các hành động được ghi: upload/xóa CV, batch upload/import, đổi quyết định shortlist/reject (có from/to, chỉ ghi khi thật sự đổi), export CSV, xóa phiên screening, đổi trạng thái/xóa JD, xóa match, claim skill.
  - Metadata chỉ gồm id, số lượng và trạng thái; không có tên file hay nội dung CV.
- Kiểm tra: `./mvnw clean test` cho **195 test, 0 lỗi**.
  - Test mới: 6 `SkillFuzzyMatcherTest`, 2 `SkillServiceTest` (fuzzy khớp skill có sẵn; không khớp vào skill "Unmapped"), 4 `ResumeTextQualityTest`, 1 `ResumeAsyncListenerTest` (PDF scan: dừng sớm, không gọi LLM), 4 `AuditLogServiceTest` (đúng actor, không lộ tên file, from/to, rollback không có log, ghi được khi không có transaction).
  - Test listener cũ đổi sang dùng đoạn CV có độ dài thực tế.
- Commit: `0c7faef` (G40), `ae785a2` (G44), `a31b075` (G36 + G37).
- Còn lại:
  - A6b (hàng chờ duyệt skill unmapped, G42) và A8b (dùng Gemini đọc PDF làm phương án dự phòng, G45) chưa làm, nên A6 và A8 chưa tick.
  - Chưa có API hay trang để xem audit log (có thể làm cùng trang admin N6).

### 2026-11-16: G33 + G34 + G35 (lọc/phân trang bằng SQL, talent pool)

- Thời gian: ước lượng ~95 phút / thực tế ~10 phút.
- **G33 (P4a) kết quả screening:** native query lọc theo decision và khoảng điểm, sắp theo điểm hoặc ngày, phân trang ngay trong DB, và ghép với kết quả match **mới nhất** của mỗi cặp (CV, JD). Chỉ nạp CV và match của trang hiện tại. Riêng sắp xếp theo tên ứng viên vẫn chạy trong bộ nhớ, vì tên nằm trong JSON. Kích thước trang tối đa 100.
- **G34 (F5a) talent pool:**
  - Phạm vi = CV của mình **cộng** CV đã apply vào JD của mình; admin thấy tất cả. Trước đây recruiter không thấy ứng viên đã apply.
  - Lọc skill theo `resume_skills` đã chuẩn hóa, khớp cả tên chuẩn lẫn alias (trước đây dò `contains` trong JSON).
  - Lọc số năm kinh nghiệm theo cột mới `resumes.total_years_experience`: migration **V7** thêm cột này và backfill từ `parsed_json`; cột được điền mỗi khi parse CV.
  - Semantic search xét 200 CV gần nhất (trước đây 50) rồi chỉ giữ những CV user được phép xem, sắp theo điểm tương đồng.
- **G35 (P4b + F5b):**
  - `GET /resumes/talent-pool` và `GET /matches/me` trả về `PageResponse` (có tham số page, size).
  - Lịch sử match chọn kết quả mới nhất cho mỗi cặp ngay trong SQL.
  - Frontend: component `LoadMoreButton` dùng chung ("Đang hiện x/y"). Talent pool tải 30 CV một lần, lịch sử match 50. Modal import lấy 100 CV gần nhất, trang Settings đếm bằng `totalElements`.
- Kiểm tra:
  - `./mvnw clean test` cho **178 test, 0 lỗi**. Test mới: 4 test `ScreeningResultsQueryTest` (sắp xếp, CV chưa có điểm xếp cuối, lọc, phân trang, giới hạn page size, chọn match mới nhất); 6 test `TalentPoolQueryTest` (phạm vi recruiter/admin, lọc skill theo tên và alias, lọc số năm, phân trang, semantic chỉ trả CV được phép xem); 1 test phân trang lịch sử match.
  - `npm run build` OK, lint vẫn 22 warning như trước.
- Commit: `7fbf73f` (backend), `f056513` (frontend).
- Lưu ý:
  - Migration V5, V6, V7 đều chưa chạy trên MySQL thật. Riêng V7 dùng `JSON_EXTRACT` / `JSON_TYPE` để backfill.
  - Modal "Import từ talent pool" chỉ hiện 100 CV gần nhất. Nếu cần nhiều hơn thì phải thêm ô tìm kiếm hoặc phân trang trong modal.
  - Query talent pool đọc thẳng bảng `job_applications` / `job_descriptions` ở mức SQL. Đây không phải vi phạm F12 ở mức code, nhưng là phụ thuộc giữa các module ở mức DB.

### 2026-11-16: G02d + G29 + G30 (sửa partial, công thức v2, batch screening)

- Thời gian: ước lượng ~90 phút / thực tế ~10 phút.
- **F16:** frontend đọc đúng field `PartialMatch{jd, candidateHas}` của backend, nên cột "Khớp một phần" (cả ở Match Result lẫn Screening Detail) không còn hiện tên trống.
- **F17 (phương án a, công thức v2):**
  - Điểm Skill = trung bình có trọng số theo từng skill, bắt buộc = 3, ưu tiên = 1.
  - Bump `formula-version` lên `v2`. Lịch sử match, bảng kết quả screening và export CSV luôn lấy kết quả mới nhất khi một cặp (CV, JD) có cả dòng v1 lẫn v2.
  - Test hồi quy: tỉ lệ mức tăng điểm giữa skill bắt buộc và skill ưu tiên đúng bằng 3:1; trong simulator, skill bắt buộc luôn tăng điểm nhiều hơn skill ưu tiên.
- **G29 (F6) + G30 (P5):**
  - Migration **V6**: thêm `processing_tasks.progress_total/done/failed`, và mở rộng `screenings.status` thêm `PARTIAL` và `FAILED`.
  - Processor chạy song song trên `screeningItemExecutor` riêng (`SCREENING_PARALLELISM`, mặc định 3). Tiến độ được ghi sau mỗi CV và không bao giờ lùi. Trạng thái cuối phản ánh đúng kết quả thật (trước đây luôn là COMPLETED).
  - Frontend: component `ScreeningStatusBadge` dùng chung; khi đang chạy hiện "Đã xử lý x/N CV · y lỗi"; xong mà có CV lỗi thì hiện toast cảnh báo thay vì báo thành công; tab "Hoàn thành" gồm cả PARTIAL và FAILED.
- Kiểm tra:
  - `./mvnw clean test` cho **167 test, 0 lỗi**. Test mới: 6 test cho `ScreeningBatchAsyncProcessorTest` (COMPLETED/PARTIAL/FAILED, retry, thứ tự tiến độ, số luồng song song tối đa, CV chưa READY được parse trước) và 1 test cho `ScoringEngineTest`.
  - `npm run build` OK. Lint vẫn 22 warning như trước.
  - ⚠️ Migration V5/V6 và giao diện chưa chạy thử với MySQL thật (cần Docker).
- Commit: `9dd567c` (G02d), `256f8e3` (G29 + G30).
- Lưu ý: `ScreeningServiceImpl` dùng một method chung để chọn kết quả match mới nhất. Kết quả match cũ theo công thức v1 vẫn còn trong DB; khi ứng viên match lại, hệ thống tạo dòng v2.

### 2026-11-16: G15–G18 (N1 What-If Simulator + claim skill)

- Thời gian: ước lượng ~155 phút / thực tế ~15 phút.
- Quyết định: **claim không đổi điểm chính thức** (lựa chọn của Claude, bạn đã đồng ý). Hệ thống lưu `claimed_skills` và `claimed_score` ("điểm nếu tính skill tự xác nhận"), recruiter thấy rõ skill nào là tự xác nhận.
- Đã làm:
  - **G15 (N1a):** `POST /api/matches/{id}/simulate {skills}`. Trả về điểm hiện tại, điểm mô phỏng, delta, breakdown, và mức tăng điểm của từng skill bắt buộc/ưu tiên chưa khớp, sắp theo mức tăng giảm dần.
    - Chỉ dùng `ScoringEngine`, **không gọi LLM hay embedding**. Điểm semantic lấy lại từ breakdown đã lưu, có test xác nhận điều này.
    - Skill mô phỏng được thêm vào cả danh sách skill lẫn technologies, giống như khi ứng viên ghi skill đó vào CV.
  - **G16 (N1b):** migration **V5** thêm cột `claimed_skills` (JSON) và `claimed_score` vào `match_results`. Endpoint `PUT /api/matches/{id}/claimed-skills {skills}` chỉ dành cho chủ CV hoặc admin. `MatchResponse` có thêm `claimedSkills` và `scoreWithClaims`.
  - Refactor: tách `MatchAccessPolicy` (quy tắc quyền dùng chung) và `MatchScoringInputLoader` (nạp skill CV/JD dùng chung). Nhờ vậy `MatchingServiceImpl` không còn gọi thẳng repository skill/resume_skill/jd_skill (giảm vi phạm F12).
  - Thêm helper `JsonColumns` để đọc cột JSON, dù driver trả JSON thô (MySQL) hay JSON bọc trong chuỗi (H2). Helper này sửa luôn lỗi đọc breakdown/explanation trong test.
  - **G17 (N1c):** component `WhatIfSimulator` trên trang Match Result: tick skill để xem điểm mô phỏng (số chạy animation), mỗi skill hiện "+N điểm", có gợi ý "Nên học trước".
  - **G18 (N1d):** nút "+ / Tôi có kỹ năng này" ở cột Còn thiếu và trong simulator. Skill đã xác nhận có badge "Tự xác nhận". Thêm thẻ "Điểm nếu tính skill tự xác nhận" dưới ScoreCircle (dùng `AnimatedNumber`, có hỗ trợ `prefers-reduced-motion`). Có đủ chuỗi EN/VI.
- File chính:
  - Backend: `matching/service/MatchSimulationService(Impl).java`, `MatchAccessPolicy.java`, `MatchScoringInputLoader.java`, `ScoringEngine.java` (`withAdditionalSkills`, `semanticComponentOverride`), `matching/controller/MatchingController.java`, `db/migration/V5__add_match_skill_claims.sql`, `common/utils/JsonColumns.java`
  - Frontend: `components/Match/WhatIfSimulator.tsx`, `AnimatedNumber.tsx`, `SkillsComparisonColumns.tsx`, `pages/MatchResultPage.tsx`, `services/matching.service.ts`, `types/match.type.ts`, `locales/en.ts`, `locales/vi.ts`
- Kiểm tra:
  - `./mvnw clean test` cho **160 test, 0 lỗi**. Có 6 test mới trong `MatchSimulationServiceTest`: baseline tái tạo đúng điểm chính thức; xếp hạng mức tăng; không gọi embedding/LLM; từ chối skill không thuộc JD; claim không đổi điểm chính thức và xóa được; candidate khác bị chặn; recruiter có ứng viên apply mô phỏng được nhưng không claim hộ được.
  - `npm run build` OK. `npm run lint` vẫn 22 warning như trước, không có warning mới.
  - ⚠️ **Chưa chạy thử trên trình duyệt**, vì chạy app cần MySQL (Docker). Migration V5 cũng chưa chạy trên MySQL thật (test dùng H2 và tắt Flyway). Cả hai sẽ chạy lần đầu khi bạn bật app.
- Commit: `3d3258f` (backend G15–G16), `6db8710` (frontend G17–G18).
- Phát hiện mới (đã thêm nhóm **G02d**):
  - **F16:** cột "Khớp một phần" hiện tên trống do FE đọc sai tên field.
  - **F17:** khi JD có ít skill ưu tiên, một skill ưu tiên có thể đáng điểm hơn một skill bắt buộc (simulator cho thấy +15 so với +12). Cần bạn chọn cách sửa.

### 2026-11-16: Dọn FQN + G04 + G06 + G09

- Thời gian: ước lượng ~70 phút (5 + 20 + 20 + 25) / thực tế ~15 phút.
- **Dọn FQN:** thay tên class viết đầy đủ trong code bằng `import` ở 9 file đã sửa trong G01–G02c (dùng một script tự kiểm tra trùng tên). Thêm quy ước này vào `CLAUDE.md`.
- **G04: P6 lazy load route:**
  - Mỗi page là một chunk riêng (`React.lazy` + `Suspense`).
  - `MainLayout` có `Suspense` riêng nên sidebar không bị nháy khi chuyển trang.
  - Thêm component `common/PageFallback`.
  - **JS tải lúc đầu giảm từ 1.177 KB xuống 270 KB** (gzip từ 316 KB xuống 86 KB), tức giảm 77%.
- **G04: F1a gỡ điểm semantic giả:**
  - `calculateSimilarity` trả về `null` thay vì 0.5 hoặc 0.7 khi VectorStore không có, CV chưa được index, hoặc lỗi. `ScoringEngine` đã có sẵn logic loại thành phần null và chia lại trọng số.
  - Endpoint similarity trả `calibratedScore = null` trong trường hợp đó.
  - Frontend: `ScoreBreakdownBars` hiện "N/A / Không áp dụng" thay vì "0 / 100" (sửa cả trường hợp education null). Biểu đồ analytics chỉ tính trung bình trên các CV có thành phần đó.
- **G06: P1a:** bỏ `@Transactional` ở `matchResumeWithJd`, `matchResumeWithJdInternal` và `getSemanticSimilarity`. Thêm test hồi quy: test sẽ fail nếu lời gọi similarity hoặc LLM explanation lại chạy trong transaction.
- **G09: A4:**
  - `SpringAiLlmClient` tự hỏi lại khi LLM trả JSON sai, gửi kèm loại lỗi, vị trí lỗi và câu trả lời bị từ chối. Mặc định hỏi lại 1 lần.
  - Thêm cấu hình `screenly.ai.structured-output` (`prompt` | `json_object` | `json_schema`) để bật `response_format` của provider. Mặc định giữ `prompt` vì chưa thử với Gemini thật.
  - Hết số lần hỏi lại thì báo `AI_PROCESSING_ERROR`, và message lỗi không chứa nội dung CV.
- File chính:
  - Backend: `ai/service/VectorStoreService(Impl).java`, `ai/client/SpringAiLlmClient.java`, `matching/service/MatchingServiceImpl.java`, `application.yml`
  - Frontend: `routes/AppRoutes.tsx`, `layouts/MainLayout.tsx`, `common/PageFallback.tsx`, `components/Match/ScoreBreakdownBars.tsx`, `components/Analytics/ScreeningAnalyticsCard.tsx`, `locales/en.ts`, `locales/vi.ts`
- Kiểm tra:
  - `./mvnw clean test` cho **154 test, 0 lỗi**. Test mới: 3 test cho `VectorStoreServiceTest` (null thay vì điểm giả), 1 test transaction trong `MatchingServiceTest`, 5 test trong `SpringAiLlmClientTest`.
  - `npm run build` OK. `npm run lint` có 22 warning, đúng bằng số warning trước khi sửa; không có warning mới từ các file đã đụng tới.
- Commit (trên branch `fix/access-control-hardening`): `851502e` (dọn FQN), `81b0bde` (G04), `92cbf03` (G06), `d827d2b` (G09).
- Còn lại / lưu ý:
  - Các kết quả match cũ trong DB và cache vẫn giữ điểm semantic giả 0.5/0.7. Kết quả mới thì đúng.
  - G03 sẽ thử bật `json_schema` với Gemini thật.

### 2026-11-16: G02b + G02c (F14 quyền xem CV, F15 quyền xem JD)

- Thời gian: ước lượng ~50 phút / thực tế ~10 phút.
- Đã làm:
  - **F14:** `getResumeAndCheckViewPermission` không còn cho mọi recruiter xem mọi CV. Giờ chỉ chủ sở hữu, ADMIN, hoặc recruiter có JD mà CV đó đã apply vào mới xem được. Quy tắc này áp dụng cho cả `GET /resumes/{id}` và `GET /resumes/{id}/file`.
    - Thêm `JobApplicationRepository.existsByResumeIdAndJdOwnerId` (một query JPQL) và `JobDescriptionService.hasApplicationWithResumeToOwner`.
  - **F15:** `GET /jds/{id}` có kiểm tra quyền (`canView`):
    - Được xem khi user là ADMIN, là chủ JD, hoặc JD là JD mẫu.
    - Hoặc JD là tin đã đăng: chủ JD là recruiter/admin và JD chưa CLOSED.
    - Hoặc user đã apply vào JD, hoặc user là recruiter có screening dùng JD đó.
  - **Explore Jobs:** chỉ còn liệt kê tin do recruiter/admin đăng và JD mẫu. Trước đây trang này hiện cả JD mà candidate tự dán để match, tức lộ dữ liệu riêng và cho phép người khác "apply" vào. Mình sửa phần này cùng F15 vì nếu để nguyên thì danh sách sẽ hiện những JD mà bấm vào xem chi tiết lại bị 403.
- File chính:
  - `resume/service/ResumeServiceImpl.java`
  - `jd/service/JobDescriptionService(Impl).java`, `jd/repository/JobApplicationRepository.java`
  - `screening/repository/ScreeningRepository.java` (thêm `existsByJdIdAndRecruiterId`)
- Kiểm tra: `./mvnw clean test` cho **146 test, 0 lỗi**. Test mới:
  - `ResumeServiceTest`: recruiter không liên quan không xem/tải được CV; recruiter có ứng viên apply vào JD của mình thì xem được.
  - `JobDescriptionServiceTest`: tin OPEN của recruiter ai cũng xem được; tin CLOSED bị ẩn với người ngoài; JD riêng của candidate bị ẩn với người khác và không xuất hiện trong Explore.
- Còn lại / lưu ý:
  - Đã rà các luồng frontend: modal JD ở Explore, JobOpenings, Screenings, ScreeningDetail và modal CV ứng viên ở `JdApplicantsModal` vẫn đúng quyền.
  - JD candidate đã tạo trước đây sẽ **biến mất khỏi Explore Jobs**. Đây là thay đổi có chủ đích.
  - `JobDescriptionServiceImpl` vẫn gọi thẳng `ScreeningRepository`, `JobApplicationRepository` và `UserRepository` (vi phạm F12 có từ trước, mình chưa sửa).

### 2026-11-16: G01b + G02 (F13 similarity, F4 phân quyền match, A2 log lộ CV)

- Thời gian: ước lượng ~60 phút / thực tế ~10 phút.
- Đã làm:
  - **F4 + F13:**
    - Thêm quy tắc chung `assertCanAccessPair` trong `MatchingServiceImpl`: ADMIN được phép; chủ sở hữu CV được phép; RECRUITER được phép khi sở hữu JD **và** CV đã apply vào JD đó.
    - Áp dụng quy tắc cho tạo match (`POST /matches`), xem match (`GET /matches/{id}`) và similarity (`GET /matches/similarity`; logic chuyển từ controller vào `MatchingService.getSemanticSimilarity`).
    - Xóa match giờ chỉ dành cho chủ sở hữu CV hoặc ADMIN.
    - Thêm `JobDescriptionService.hasApplicationWithResume` để module matching không phải gọi thẳng repository của jd.
    - `MatchingController` không còn dùng `ResumeRepository`, `JobDescriptionRepository` hay `VectorStoreService` (giảm 2 vi phạm F12).
  - **A2:**
    - `SpringAiLlmClient` chỉ log loại lỗi và độ dài response.
    - Exception khi parse không còn mang `e.getMessage()` của Jackson, vì message này có thể trích nội dung CV và bị lưu vào `processing_tasks.error_message`.
- File chính:
  - `matching/service/MatchingService(Impl).java`, `matching/controller/MatchingController.java`
  - `jd/service/JobDescriptionService(Impl).java`, `jd/repository/JobApplicationRepository.java`
  - `ai/client/SpringAiLlmClient.java`
- Kiểm tra: `./mvnw clean test` cho **141 test, 0 lỗi**. Có 7 test mới trong `MatchingServiceTest`:
  - Recruiter sở hữu JD có ứng viên apply: xem được match.
  - Recruiter không liên quan: không xem được match, không tạo match được, không tính similarity được.
  - Recruiter không xóa được match của candidate.
  - Candidate khác: không tính similarity được.
  - Chủ sở hữu: tính similarity được.
  - `MatchingControllerTest` đổi sang mock `MatchingService` cho endpoint similarity.
- Còn lại / lưu ý:
  - Phát hiện **F14** 🔴: mọi recruiter xem và tải được CV của bất kỳ ai qua `/resumes/{id}` và `/resumes/{id}/file`. Đã thêm nhóm G02b.
  - Phát hiện **F15** 🟡: `GET /jds/{id}` không kiểm tra quyền. Đã thêm nhóm G02c.

### 2026-11-16: G01 (F3 semantic-search lộ CV, F10 bí mật trong repo)

- Thời gian: ước lượng ~40 phút / thực tế ~10 phút.
- Đã làm:
  - **F3:**
    - `POST /api/matches/semantic-search` giờ chỉ dành cho RECRUITER/ADMIN. Chặn ở 2 lớp: URL rule trong `SecurityConfig` và kiểm tra role trong service (candidate nhận 403).
    - Logic chuyển sang `ResumeService.semanticSearch`: recruiter chỉ nhận CV của chính mình (lấy dư ×5 từ VectorStore, tối đa 100, rồi lọc theo `owner_id` trong DB); admin thấy tất cả.
    - Validate `topK` trong khoảng 1–50, `threshold` 0–1, query dài tối đa 2000 ký tự. Bỏ việc ghi nội dung query ra log.
  - **F10:**
    - Bỏ JWT secret mặc định khỏi `application.yml` và `JwtServiceImpl`. Thêm kiểm tra lúc khởi động: thiếu secret, secret không phải Base64, hoặc ngắn hơn 32 byte thì app dừng ngay kèm hướng dẫn `openssl rand -base64 32`.
    - Xóa `db/seed/admin.sql` (chứa email thật và mật khẩu `123456`). Thay bằng `AdminAccountInitializer`: tạo tài khoản ADMIN từ `ADMIN_EMAIL`/`ADMIN_PASSWORD` khi khởi động, mật khẩu tối thiểu 8 ký tự, tài khoản đã tồn tại thì không sửa.
    - Cập nhật `.env.example`.
- File chính:
  - `matching/controller/MatchingController.java`, `matching/dto/request/SemanticSearchRequest.java`
  - `resume/service/ResumeService(Impl).java`, `common/config/SecurityConfig.java`
  - `auth/service/JwtServiceImpl.java`, `auth/service/AdminAccountInitializer.java` (mới)
  - `application.yml`, `.env.example`
- Kiểm tra: `./mvnw clean test` cho **134 test, 0 lỗi**. Test mới:
  - `MatchingControllerTest`: recruiter chỉ thấy CV của mình, admin thấy tất cả, candidate nhận 403, `topK` quá lớn nhận 400.
  - `AdminAccountInitializerTest` (4 test), `JwtSecretValidationTest` (4 test).
- Còn lại / lưu ý:
  - **Bạn cần làm:** `.env` hiện vẫn dùng JWT secret mặc định cũ, giá trị này đã công khai trong git. App vẫn chạy được, nhưng nên đổi secret (xem báo cáo).
  - Email và mật khẩu cũ vẫn còn trong lịch sử git.
  - Phát hiện thêm **F13**: `GET /matches/similarity` không kiểm tra quyền. Đã thêm vào backlog, nhóm G01b.

### 2026-11-16: Khởi tạo
- Đã làm: tạo `CLAUDE.md`, review toàn dự án, tạo `docs/improvements.md` và `docs/process.md`.
- Dọn file md: xóa `error.md` (stack trace cũ), `test.md` (nháp mô tả dự án cho CV), `frontend/README.md` (template Vite). Chuyển `AI_Resume_Screening.md`, `plans.md`, `tech.md`, `update.md` vào `docs/`. Có thể khôi phục file đã xóa bằng `git checkout e00b9fe -- <file>`.
- Gộp tài liệu: nội dung `update.md` vào N1, các mục chưa làm của `plans.md` (Phase 8–9) vào R1–R5, rồi xóa `update.md`, `plans.md`, `tech.md` (`tech.md` trùng mục 3 và 6 của spec; phiên bản chính xác xem `pom.xml` và `package.json`).
- Sửa F2: logic project relevance đúng theo spec, vấn đề thật là so khớp chuỗi quá lỏng.
- Viết lại spec thành `docs/SPEC.md` (v2), khớp với code:
  - Đưa job board và `job_applications` vào phạm vi, thêm role ADMIN.
  - Cập nhật bảng DB (V3, V4) và toàn bộ REST API.
  - Sửa mâu thuẫn trong spec: roadmap cũ có ý "BLOB + cosine trong Java" trái với quy tắc dùng VectorStore.
  - Đánh dấu ⚠️ những chỗ code còn lệch spec.
  - Bỏ roadmap M0–M3 và các prompt mẫu cho Antigravity (đã có `CLAUDE.md` và `improvements.md` thay thế).
- Thêm mục F12 (vi phạm quy tắc phụ thuộc giữa các module).
- Chốt định vị "AI matching minh bạch" (SPEC mục 1). Thêm tính năng tạo khác biệt N8–N12, kế hoạch nâng cấp AI screening A1–A9, thiết kế trợ lý RAG (SPEC mục 16) và các mục C1–C7. Sắp lại thứ tự ưu tiên.
- Chưa sửa code.
