# Checklist test tay qua Swagger (G68, R1b)

Mục đích: tự tay kiểm tra phân quyền giữa các vai trò và việc chặn file giả mạo, ngoài phần test tự động (`./mvnw test`). Mỗi dòng ghi kết quả mong đợi; đúng thì tick.

## 0. Chuẩn bị

1. Chạy backend: `cd backend && ./mvnw spring-boot:run "-Dspring-boot.run.profiles=demo"` (Windows: `mvnw.cmd`). Mở Swagger tại <http://localhost:8080/docs>.
2. Tài khoản (profile `demo`, mật khẩu `Demo@123456`): `demo.candidate@screenly.dev` (CANDIDATE), `demo.recruiter@screenly.dev` (RECRUITER). Tạo thêm một ứng viên thứ hai qua `POST /api/auth/register` (vai trò mặc định CANDIDATE). ADMIN: đặt `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env` rồi chạy lại backend.
3. Lấy token: `POST /api/auth/login` → copy `result.accessToken` → nút **Authorize** (góc phải Swagger) → dán token (không cần chữ `Bearer`). Đổi vai trò = Authorize lại với token khác. Token hết hạn sau 15 phút.
4. Ghi lại vài id để dùng ở dưới: id CV của mỗi ứng viên (`GET /api/resumes/me`), id tin của recruiter (`GET /api/jds/me`), id phiên lọc (`GET /api/screenings`).
5. Tạo file giả (PowerShell, thư mục bất kỳ ngoài repo):

```powershell
Set-Content fake.pdf "day khong phai PDF"                 # đuôi .pdf, nội dung chữ
Set-Content fake.docx "day khong phai DOCX"               # đuôi .docx, không phải ZIP
Set-Content cv.txt "noi dung CV"                          # đuôi không cho phép
Copy-Item C:\Windows\System32\notepad.exe notepad.pdf     # file chạy được đổi đuôi
fsutil file createnew big.pdf 6291456                     # 6 MB (> giới hạn 5 MB)
New-Item empty.pdf -ItemType File                         # file rỗng
```

## 1. Xác thực

| ✓ | Thao tác | Mong đợi |
| --- | --- | --- |
| [ ] | Gọi `GET /api/resumes/me` khi chưa Authorize | 401 |
| [ ] | Authorize bằng token sửa 1 ký tự rồi gọi lại | 401 |
| [ ] | `POST /api/auth/register` với `"role": "ADMIN"` | 400, không tạo tài khoản |
| [ ] | `POST /api/auth/login` sai mật khẩu 1 lần | 401 `INVALID_CREDENTIALS` |
| [ ] | `POST /api/auth/refresh` dùng lại refresh token đã dùng một lần | 401 (token xoay vòng) |
| [ ] | `POST /api/auth/forgot-password` với email không có tài khoản | 200, cùng câu trả lời như email có thật (hoặc 503 nếu chưa cấu hình SMTP) |
| [ ] | `POST /api/auth/reset-password` với token bịa | 400 `RESET_TOKEN_INVALID` |

## 2. Phân quyền theo vai trò

| ✓ | Vai trò | Thao tác | Mong đợi |
| --- | --- | --- | --- |
| [ ] | CANDIDATE | `GET /api/screenings` | 403 |
| [ ] | CANDIDATE | `GET /api/message-templates` | 403 |
| [ ] | CANDIDATE | `GET /api/admin/audit-logs` (hoặc endpoint `/api/admin/**` bất kỳ) | 403 |
| [ ] | RECRUITER | endpoint `/api/admin/**` bất kỳ | 403 |
| [ ] | RECRUITER | `GET /actuator/metrics` | 403; `GET /actuator/health` chỉ thấy `status` |
| [ ] | ADMIN | `GET /actuator/metrics` | 200 |

## 3. Quyền theo chủ sở hữu (cùng vai trò, khác người)

| ✓ | Thao tác | Mong đợi |
| --- | --- | --- |
| [ ] | Ứng viên B: `GET /api/resumes/{id CV của ứng viên A}` | 403 / 404, không trả nội dung |
| [ ] | Ứng viên B: tải file gốc CV của A (`GET /api/resumes/{id}/file`) | 403 / 404 |
| [ ] | Ứng viên B: `DELETE /api/resumes/{id CV của A}` | 403 / 404, CV còn nguyên |
| [ ] | Ứng viên B: xem kết quả so khớp của A (`GET /api/matches/{id}`) | 403 / 404 |
| [ ] | Recruiter khác: `GET /api/jds/{id}/pipeline` của tin không phải của mình | 403 |
| [ ] | Recruiter khác: `PUT /api/jds/{id}` sửa tin không phải của mình | 403 |
| [ ] | Recruiter: xem CV ứng viên chưa ứng tuyển tin nào của mình và chưa công khai | 403 |
| [ ] | Ứng viên: `POST /api/jds/{id}/apply` với `resumeId` của người khác | 403 |
| [ ] | Ứng viên: `POST /api/jds/{id}/apply` vào tin đã đóng hoặc quá hạn nộp | 400 |
| [ ] | Ứng viên B: trả lời offer / yêu cầu liên kết CV (`/api/jds/link-requests/{id}/respond`) của ứng viên A | 400, không đổi gì |
| [ ] | Recruiter: xem ảnh đại diện ứng viên chưa bật "cho nhà tuyển dụng xem" (`GET /api/users/{id}/avatar`) | 403 / 404 |

## 4. File giả mạo (`POST /api/resumes`, multipart `file`)

| ✓ | File | Mong đợi |
| --- | --- | --- |
| [ ] | `fake.pdf` (chữ, đuôi .pdf) | 400 `INVALID_FILE_TYPE` ("not a valid PDF") |
| [ ] | `fake.docx` (không phải ZIP) | 400 `INVALID_FILE_TYPE` |
| [ ] | `cv.txt` | 400 `INVALID_FILE_TYPE` |
| [ ] | `notepad.pdf` (file .exe đổi đuôi) | 400 `INVALID_FILE_TYPE` |
| [ ] | `big.pdf` (6 MB) | 400 / 413 `FILE_TOO_LARGE` |
| [ ] | `empty.pdf` | 400 |
| [ ] | PDF thật | 201, trả `taskId`; `GET /api/tasks/{taskId}` tới `DONE`, CV thành `READY` |
| [ ] | Ảnh đại diện: đổi đuôi `notepad.exe` thành `.png` rồi tải ở `POST /api/users/me/avatar` | 400 (định dạng nhận theo magic bytes) |

Sau mỗi file bị từ chối: thư mục `uploads/resumes` không có thêm file mới.

## 5. Giới hạn tần suất (cần Redis đang chạy)

| ✓ | Thao tác | Mong đợi |
| --- | --- | --- |
| [ ] | Gọi `POST /api/resumes` 11 lần trong 1 phút | Lần 11 bị 429 |
| [ ] | Gọi `POST /api/auth/forgot-password` 6 lần trong 15 phút | Lần 6 bị 429 |

## 6. Ghi kết quả

Ngày test, người test, số dòng đạt / tổng, và các dòng sai (kèm request + response) ghi vào mục Nhật ký của `docs/process.md`.
