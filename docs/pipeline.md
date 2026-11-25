# Pipeline tuyển dụng (đề xuất N18)

> Trạng thái: **đã làm xong 2026-11-19** (G102–G110). Đã chốt 2026-11-19 (Q1–Q7 theo khuyến nghị, xem mục 8). Đã vào backlog: mục `N18`, nhóm G102–G110 trong `improvements.md`. Bước đầu là mockup (G102). Mockup (4 màn: bảng Tuyển dụng, ngăn kéo thẻ, Đơn ứng tuyển có offer, bảng trên mobile): <https://claude.ai/artifact/TzNEXgjub2YK4RaFniP5BH>.
> Ngày viết: 2026-11-19. Dựa trên code sau N5 (G83–G85, commit `c96a37e`).

## 1. Vấn đề hiện tại

| # | Vấn đề | Hệ quả |
| --- | --- | --- |
| 1 | **Hai luồng không nối với nhau.** Lọc hồ sơ (`screenings`, quyết định Shortlist/Reject) và Tin tuyển dụng → ứng viên (`job_applications`, đổi trạng thái) là hai thế giới riêng. | Shortlist một người trong phiên lọc không đưa họ sang Phỏng vấn ở đâu cả. Ứng viên tự ứng tuyển cũng không xuất hiện trong phiên lọc. |
| 2 | **Pipeline nằm khuất.** Trạng thái chỉ là một ô chọn trong ngăn kéo danh sách ứng viên của từng tin. | Không có chỗ nhìn toàn cảnh "ai đang ở bước nào, kẹt ở đâu". |
| 3 | **Không có điểm kết thúc.** `OFFER` là bước cuối; ứng viên không nhận hay từ chối được; không có "Đã tuyển". | Quy trình dừng lửng ở offer, không biết ai thực sự được tuyển. |

## 2. Mục tiêu

- Một chỗ duy nhất cho recruiter theo dõi mọi ứng viên của một tin tuyển dụng, bất kể họ đến từ đâu.
- Phiên lọc hồ sơ trở thành **nguồn đầu vào** của pipeline, không phải điểm cuối.
- Offer là một bước có hai chiều: recruiter gửi, ứng viên nhận hoặc từ chối.
- Có trạng thái cuối rõ ràng: **Đã tuyển** hoặc **Đã loại** (kèm lý do).

Không đổi: điểm match vẫn do `ScoringEngine` tính, LLM không tham gia pipeline. Không thêm công nghệ ngoài spec. Không làm lịch phỏng vấn (spec §2 "Ngoài phạm vi").

## 3. Các bước của pipeline

```
Mới ứng tuyển → Đang xem xét → Vào vòng trong → Phỏng vấn → Offer → Đã tuyển
     (APPLIED)     (REVIEWING)     (SHORTLISTED)   (INTERVIEW)  (OFFER)  (HIRED)

Đã loại (REJECTED): đặt được từ bất kỳ bước nào, kèm lý do
```

- Giữ nguyên các giá trị enum đã có (`JobApplicationStatus`), chỉ thêm `HIRED`. Không đổi tên để khỏi migrate dữ liệu cũ.
- Chuyển bước **tự do** (tiến hoặc lùi), trừ các luật:
  - Chỉ vào `HIRED` khi offer đã được nhận, hoặc recruiter tự đánh dấu với CV không có tài khoản ứng viên.
  - Rời `OFFER` khi offer còn đang chờ thì offer đó tự chuyển sang `WITHDRAWN` (rút lại).
  - **F23:** `HIRED` chỉ chuyển được sang `REJECTED` (hủy sau khi tuyển, lý do mặc định `CANCELLED_AFTER_HIRE`, giao diện bắt chọn lý do). Thẻ có tài khoản đang `REJECTED` mà offer gần nhất đã được nhận thì được đưa lại `HIRED` (sửa loại nhầm). Phía ứng viên: đơn đã bị loại thì không hiện "Bạn đã nhận offer này".
- **Lý do loại** (khi vào `REJECTED`): `NOT_FIT` (không phù hợp), `CANDIDATE_DECLINED` (ứng viên từ chối offer), `WITHDRAWN` (ứng viên rút đơn), `CANCELLED_AFTER_HIRE` (hủy sau khi tuyển, F23), `OTHER` (khác, kèm ghi chú). Ứng viên chỉ thấy câu chung "chưa được chọn", không thấy lý do nội bộ.

## 4. Nguồn đưa ứng viên vào pipeline

| Nguồn | Cách vào | Bước bắt đầu | Ghi chú |
| --- | --- | --- | --- |
| Tự ứng tuyển | Ứng viên bấm Ứng tuyển (như hiện nay) | `APPLIED` | Có tài khoản ứng viên, nhận thông báo |
| Phiên lọc hồ sơ | Recruiter bấm **"Đưa vào tuyển dụng"** trên ứng viên đã Shortlist (từng người hoặc hàng loạt) | `SHORTLISTED` | JD của phiên chính là tin tuyển dụng đích |
| Kho ứng viên | Nút **"+ Thêm ứng viên"** trên bảng, chọn từ Kho | `REVIEWING` | Dùng lại hộp chọn của ImportTalentModal |

- Một CV chỉ có **một thẻ cho mỗi tin tuyển dụng** (unique `jd_id, resume_id`). Đưa vào lần nữa thì báo "đã có trong pipeline ở bước X".
- CV do recruiter tải lên (chủ CV là recruiter) có `candidate_id = null`: không có ai để thông báo, recruiter tự đánh dấu các bước, kể cả offer.
- **Chốt lại ở F25 (thay luật G103):** thẻ gắn `candidate_id` khi CV thuộc **tài khoản ứng viên**, dù ứng viên tự nộp hay recruiter thêm từ Kho / phiên lọc (khi đó ứng viên thấy đơn với nhãn "Nhà tuyển dụng mời" và nhận thông báo `APPLICATION_INVITED`; muốn thành Đã tuyển phải qua offer họ tự nhận). Ứng viên đã có thẻ trong tin (bằng CV khác) thì không tạo thẻ thứ hai. CV do **recruiter tự tải lên** (chủ CV là recruiter) vẫn không gắn ai, kể cả khi người trong CV có tài khoản: hệ thống không biết CV đó của tài khoản nào. V15 gắn tài khoản cho thẻ cũ thỏa luật mới.
- **Chốt khi code (G103):** ứng viên nộp vào tin bằng một CV đã là thẻ do recruiter thêm thì **gắn ứng viên vào thẻ đó** (không tạo dòng mới); nếu thẻ đang ở Đã loại thì quay về Mới ứng tuyển. Bạn có thể đổi luật này.
- **Phiên lọc ẩn danh** (N11): khi đưa người từ phiên ẩn danh sang pipeline thì danh tính được lộ ra, vì phỏng vấn cần biết là ai. Nút phải hỏi xác nhận rõ ("Thông tin ứng viên sẽ hiện trong pipeline"), và ghi audit. Xem câu hỏi Q5.

## 5. Giao diện

### 5.1 Recruiter: trang "Tuyển dụng" (mục mới trên menu)

Menu recruiter: Tổng quan · Tin tuyển dụng · **Tuyển dụng** · Lọc hồ sơ · Kho ứng viên · Khám phá việc làm.

```
Tuyển dụng ▸ [Backend Engineer ▾]   Tìm ứng viên…            [+ Thêm ứng viên]
┌ Mới (4) ──┐┌ Xem xét (2)┐┌ Vòng trong(3)┐┌ Phỏng vấn(2)┐┌ Offer (1) ──┐┌ Đã tuyển(1)┐
│ An  82    ││ Bình 76    ││ Cường 80     ││ Chi  88     ││ Dũng 91     ││ Hà  85 ✓   │
│ Tự ứng    ││ Kho ƯV     ││ Từ phiên lọc ││ Kho ƯV      ││ ⏳ chờ trả  ││ Bắt đầu    │
│ 2 ngày    ││ 5 ngày ⚠   ││ 1 ngày       ││ 3 ngày      ││   lời, 3 ng ││ 01/12      │
└───────────┘└────────────┘└──────────────┘└─────────────┘└─────────────┘└────────────┘
                                                              Đã loại (5) ▸ (thu gọn)
```

- **Chọn tin tuyển dụng** ở đầu trang (mặc định tin mở gần nhất). Mở từ trang Tin tuyển dụng thì vào thẳng bảng của tin đó (`/pipeline?jd=12`).
- **Thẻ ứng viên:** ảnh (theo luật N14), tên, điểm Fit, nhãn nguồn, số ngày ở bước hiện tại (⚠ khi quá 7 ngày).
- **Chuyển bước:** kéo thả giữa các cột; và nút **"Chuyển sang…"** trên mỗi thẻ cho bàn phím và màn hình nhỏ. Trên mobile hiển thị dạng danh sách theo bước (Tabs) thay vì cột ngang.
- **Bấm thẻ** mở ngăn kéo chi tiết gồm:
  - Fit Report (đã có, N8) và xem CV.
  - Lịch sử các bước: ai chuyển, lúc nào.
  - Ghi chú nội bộ của recruiter.
  - Khu offer: gửi, xem trạng thái, rút lại.
- **F24:** bảng có 5 cột đang chạy (Mới ứng tuyển → Offer). **Đã tuyển** và **Đã loại** là 2 mục thu gọn bên dưới: Đã tuyển liệt kê gọn (tên, nguồn, ngày bắt đầu, nút Chi tiết) và vẫn thả thẻ vào được; thẻ bị khóa kéo qua thì hiện lý do. Đã loại lọc được theo lý do, không thả vào. Thẻ ở cột Offer chưa có offer thì hiện "Chưa gửi offer" kèm nút Gửi offer.
- Ngăn kéo "Danh sách ứng viên" hiện có ở trang Tin tuyển dụng thay bằng nút **"Mở pipeline"**; ô chọn trạng thái của G85 bỏ đi vì bảng đã thay thế.

### 5.2 Recruiter: liên kết từ Lọc hồ sơ

- Bảng xếp hạng: ứng viên đã Shortlist có nút **"Đưa vào tuyển dụng"**; chọn nhiều người thì có nút hàng loạt trên thanh chọn (dùng lại thanh của N4).
- Ứng viên đã nằm trong pipeline hiện nhãn "Đang ở: Phỏng vấn" thay cho nút.

### 5.3 Ứng viên: trang Đơn ứng tuyển

- Giữ thanh tiến trình (G85), thêm bước Đã tuyển.
- **Thẻ offer** khi có offer đang chờ: ngày bắt đầu, ghi chú, hạn trả lời, hai nút **Nhận offer** / **Từ chối** (có hộp xác nhận).
- Lịch sử ngắn: "Đã nộp 10/11 · Vào vòng trong 14/11 · Mời phỏng vấn 16/11".
- Rút đơn: hiện tại là xóa hẳn hồ sơ. Đề xuất đổi thành chuyển sang `REJECTED` với lý do `WITHDRAWN`, để recruiter vẫn thấy lịch sử (xem Q6).

### 5.4 Thông báo (mở rộng N5)

| Sự kiện | Người nhận | Loại thông báo |
| --- | --- | --- |
| Đổi bước (F27: chỉ lần đầu vào Phỏng vấn và lần đầu bị loại; các bước khác và kéo qua lại không báo) | Ứng viên | `APPLICATION_STATUS_CHANGED` (đã có) |
| Gửi offer | Ứng viên | `OFFER_SENT` (mới) |
| Ứng viên nhận / từ chối offer | Recruiter chủ tin | `OFFER_RESPONDED` (mới) |
| Ứng viên mới tự ứng tuyển | Recruiter chủ tin | `APPLICATION_RECEIVED` (mới) |

Vì recruiter bắt đầu có thông báo, chuông trên thanh trên hiện cho cả recruiter (hiện chỉ hiện cho ứng viên).

## 6. Dữ liệu

Hướng chọn: **mở rộng `job_applications`** thay vì tạo bảng pipeline riêng. Bảng này đã là cặp (tin tuyển dụng, CV, ứng viên), nên coi mỗi dòng là "một thẻ trong pipeline".

### 6.1 Migration (V13 trở đi)

| Bảng | Thay đổi |
| --- | --- |
| `job_applications` | `candidate_id` cho phép NULL (CV không có tài khoản ứng viên) · thêm `source` ENUM(`APPLICATION`, `SCREENING`, `TALENT_POOL`) mặc định `APPLICATION` · thêm `HIRED` vào ENUM `status` · thêm `stage_changed_at` TIMESTAMP · thêm `rejection_reason` VARCHAR(30) NULL · thêm `recruiter_note` TEXT NULL (khác `note` là lời nhắn của ứng viên khi nộp) · thêm `added_by` BIGINT NULL · UNIQUE (`jd_id`, `resume_id`) |
| `application_stage_events` (mới) | `id`, `application_id` (FK cascade), `from_status`, `to_status`, `actor_id`, `created_at`. Dùng cho lịch sử bước của cả hai phía. (`audit_logs` chỉ dành cho ADMIN nên không dùng chung.) |
| `offers` (mới) | `id`, `application_id` (FK cascade), `start_date` DATE NULL, `note` TEXT NULL, `salary_text` VARCHAR(100) NULL (tùy Q2), `expires_at` TIMESTAMP NULL, `status` ENUM(`SENT`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `EXPIRED`), `sent_by`, `responded_at`, `created_at`. Tối đa một offer `SENT` cho mỗi hồ sơ. |
| `job_descriptions` (chỉ khi chọn Q1 = B) | thêm `department` VARCHAR(100) NULL; `job_applications` thêm `team` VARCHAR(100) NULL |

Kiểm tra trước khi viết migration: dữ liệu cũ có trùng (`jd_id`, `resume_id`) không. Hiện `applyToJob` chặn trùng theo (`jd_id`, `candidate_id`), nên có thể có cùng CV hai lần nếu khác ứng viên (rất hiếm). Nếu trùng thì báo trước, không tự xóa.

### 6.2 Luật offer

- Gửi offer: hồ sơ còn ở một bước đang chạy (F24: không bắt buộc qua `INTERVIEW`; trước đó chỉ `INTERVIEW` / `OFFER`), và không có offer `SENT` khác. Gửi thì hồ sơ tự sang `OFFER`. Trên bảng, chuyển ứng viên có tài khoản sang cột Offer là mở form gửi offer (không đổi cột suông).
- Ứng viên **nhận** thì offer → `ACCEPTED`, hồ sơ → `HIRED`. **Từ chối** thì offer → `DECLINED`, hồ sơ → `REJECTED` (lý do `CANDIDATE_DECLINED`).
- Quá `expires_at` mà chưa trả lời: offer → `EXPIRED` khi có người đọc tới. Không chạy job định kỳ (không thêm scheduler); hồ sơ vẫn ở `OFFER` để recruiter quyết.
- CV không có tài khoản ứng viên: recruiter bấm "Đánh dấu đã nhận / đã từ chối" thay cho ứng viên.

## 7. API (dự kiến)

```
# Recruiter (chủ tin / ADMIN)
GET    /jds/{id}/pipeline                         các thẻ theo bước + số lượng mỗi bước
POST   /jds/{id}/pipeline                         {resumeIds, source} thêm từ Kho ứng viên / phiên lọc
PATCH  /jds/applications/{id}/status              (đã có, G83) thêm {rejectionReason, note}; ghi stage event
PATCH  /jds/applications/{id}/recruiter-note      {note}
GET    /jds/applications/{id}/history             lịch sử bước
POST   /jds/applications/{id}/offers              {startDate, note, salaryText?, expiresAt}
POST   /offers/{id}/withdraw
POST   /offers/{id}/mark-response                 {accepted} cho CV không có tài khoản ứng viên
POST   /screenings/{id}/items/to-pipeline         {itemIds} đưa người đã Shortlist sang tin tuyển dụng của phiên

# Ứng viên (chủ hồ sơ)
GET    /jds/my-applications                       (đã có) thêm offer đang chờ + lịch sử ngắn
POST   /offers/{id}/accept
POST   /offers/{id}/decline                       {reason?}
POST   /jds/applications/{id}/withdraw            rút đơn (thay cho xóa, tùy Q6)
```

Mọi API kiểm tra quyền ở service như hiện nay. Mọi thao tác chuyển bước, gửi/nhận offer đều ghi `audit_logs` và `application_stage_events`. Không gọi LLM.

## 8. Câu hỏi đã chốt

Bạn chọn "theo khuyên" (2026-11-19): mọi câu lấy đúng cột "Claude khuyên". Vì Q1 = A nên bỏ nhóm N18i.

| # | Câu hỏi | Lựa chọn | Claude khuyên (đã chốt) |
| --- | --- | --- | --- |
| Q1 | Sau "Đã tuyển" có gán phòng ban/team không? (Spec hiện chưa có phần onboarding.) | A. Dừng ở Đã tuyển · B. Thêm phòng ban/team + ngày bắt đầu + danh sách "Đã tuyển" | A (B làm sau nếu cần) |
| Q2 | Offer gồm những trường gì? | Ngày bắt đầu + ghi chú + hạn trả lời · có thêm mức lương (chữ tự do) | Có lương dạng chữ tự do, không bắt buộc |
| Q3 | Shortlist trong phiên lọc có tự vào pipeline không? | Tự động · bấm "Đưa vào tuyển dụng" | Bấm nút (có phiên lọc chỉ để thử) |
| Q4 | Có làm mockup trước khi code không? | Có · Không | Có (như lần UI rebuild) |
| Q5 | Đưa người từ phiên lọc **ẩn danh** sang pipeline? | Cho phép, hỏi xác nhận rồi lộ danh tính · Không cho, phải tắt ẩn danh trước | Cho phép kèm xác nhận + audit |
| Q6 | Ứng viên rút đơn | Giữ như hiện nay (xóa hẳn) · Chuyển sang Đã loại, lý do "rút đơn" | Chuyển sang Đã loại |
| Q7 | Kéo-thả | Tự viết bằng HTML5 drag-and-drop + nút "Chuyển sang…" · thêm thư viện (ví dụ dnd-kit) | Tự viết (quy ước UI: không thêm thư viện) |

## 9. Chia nhóm (dự kiến, mỗi nhóm ≤ 45 phút)

| Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- |
| N18a | Migration mở rộng `job_applications` + `application_stage_events`; `HIRED`, lý do loại, ghi stage event khi đổi bước | 45 | |
| N18b | API bảng theo tin tuyển dụng + thêm từ Kho ứng viên + ghi chú nội bộ + lịch sử | 45 | N18a |
| N18c | Đưa người đã Shortlist từ phiên lọc sang pipeline (kể cả ẩn danh, Q5) | 30 | N18b |
| N18d | Offer: bảng `offers`, gửi / rút / nhận / từ chối / hết hạn, thông báo 2 chiều | 45 | N18a |
| N18e | FE: trang Tuyển dụng + menu + bảng cột (mobile dạng Tabs) | 45 | N18b |
| N18f | FE: kéo-thả + "Chuyển sang…" + ngăn kéo chi tiết thẻ (lịch sử, ghi chú, offer) | 45 | N18e, N18d |
| N18g | FE: nút "Đưa vào tuyển dụng" ở Lọc hồ sơ; bỏ ô chọn trạng thái G85 trong danh sách ứng viên, thay bằng "Mở pipeline" | 30 | N18c, N18e |
| N18h | FE ứng viên: thẻ offer Nhận/Từ chối, lịch sử ngắn, rút đơn (Q6); chuông cho recruiter | 45 | N18d |
| N18i | (chỉ khi Q1 = B) phòng ban/team + danh sách Đã tuyển | 45 | N18d |

Tổng: khoảng 330 phút (5,5 giờ), thêm 45 phút nếu chọn Q1 = B, thêm khoảng 30 phút nếu làm mockup (Q4).

## 10. Rủi ro và lưu ý

- **Dữ liệu cũ:** thêm UNIQUE (`jd_id`, `resume_id`) có thể vướng dữ liệu trùng (mục 6.1). Kiểm tra bằng truy vấn trước khi viết migration.
- **Test migration:** integration test G38 (Testcontainers) sẽ chạy V13+ trên MySQL 8.4; cần Docker Desktop đang chạy.
- **Quyền:** recruiter chỉ thấy pipeline của tin mình sở hữu; ứng viên chỉ thấy hồ sơ và offer của mình; ảnh đại diện vẫn theo luật N14.
- **Phạm vi spec:** khi bạn chốt, cập nhật SPEC §2 (phạm vi), §7 (bảng) và §8 (API) cùng lúc với code, như các nhóm trước.
