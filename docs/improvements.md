# Screenly: Danh sách cải thiện
- [x] **N34 🟡 ⏱~40p Số lượng cần tuyển** (bạn chọn 2026-11-28): tin có "Cần tuyển N" (V22), trang Tuyển dụng hiện "Đã tuyển x/N", đủ thì gợi ý đóng tin (dùng luồng N32).- [x] **N35 🟢 ⏱~30p Nộp lại sau khi tự rút đơn** (bạn chọn 2026-11-28): đơn đã tự rút thì ứng viên nộp lại được (dùng lại thẻ cũ, giữ lịch sử, về Mới ứng tuyển); câu xác nhận rút đơn sửa theo.

### Kế hoạch 2026-11-28 (chờ làm ở phiên sau)

- [x] **N36 🔴 ⏱~135p Form tạo / sửa tin tuyển dụng đầy đủ** (bạn yêu cầu 2026-11-28, kèm ảnh form "Tạo vị trí mới" chỉ có tên + ô dán JD)
  - Vấn đề: tin chỉ có tiêu đề + nội dung JD dán vào; không có công ty, địa điểm, lương, hình thức làm việc… nên trang Việc làm thiếu thông tin và không lọc được; tin đã tạo không sửa được thông tin.
  - Trường mới (V23, `job_descriptions`): `company_name` (mặc định lấy từ hồ sơ recruiter, sửa được theo tin), `location` (thành phố + địa chỉ), `work_mode` (ONSITE / HYBRID / REMOTE), `employment_type` (FULL_TIME / PART_TIME / INTERNSHIP / CONTRACT), `job_level` (INTERN / FRESHER / JUNIOR / MIDDLE / SENIOR / LEAD), `salary_min`, `salary_max` (VND / tháng; trống = thỏa thuận), `application_deadline` (ngày). Dùng lại `headcount` (N34), `minYears`, `educationLevel` sẵn có.
  - AI gợi ý điền: `JdStructuredData` đã có `location`, `workMode` → khi dán JD thì gợi ý điền các ô này, người dùng sửa được (AI chỉ gợi ý, không quyết định).
  - Hạn nộp: quá hạn thì tin hiện "Hết hạn nhận hồ sơ" và chặn nộp đơn (backend); recruiter gia hạn được.
  - Hiển thị: thẻ tin ở trang Việc làm (công ty, địa điểm, lương, hình thức, cấp bậc, hạn nộp), chi tiết tin, gợi ý việc làm; bộ lọc Việc làm thêm địa điểm, hình thức, mức lương tối thiểu.
- [ ] **A10 🟡 ⏱~60p Năm kinh nghiệm chỉ tính đúng ngành** (A1 2026-11-27 chỉ ra): engine tính tổng năm của mọi việc nên người đổi ngành được điểm cao. Cách làm: "năm liên quan" = tổng thời gian các việc có dùng ít nhất một skill của JD (theo công nghệ / mô tả việc đã chuẩn hóa skill), dùng cho thành phần kinh nghiệm; nâng formula-version lên v5; chạy lại A1 từ cache để so (không tốn lượt AI).
- [ ] **N37 🟢 ⏱~90p Gửi email thông báo** (miễn phí: SMTP Gmail + mật khẩu ứng dụng trong `.env`): gửi kèm thông báo trong app cho offer, lịch phỏng vấn, kết quả (bị loại / tin đóng), mời ứng tuyển. Gửi nền sau khi commit; lỗi gửi không làm hỏng thao tác; không cấu hình SMTP thì tắt. Ứng viên tắt được email trong Cài đặt. ⚠️ Cần thêm `spring-boot-starter-mail` (ngoài danh sách stack trong spec): hỏi bạn trước khi làm.
- [x] **N40 🟢 ⏱~70p Gửi email cho ứng viên (thủ công)** (bạn chọn 2026-11-29, thay cho N37 tự động): nút "Gửi email" trong ngăn kéo thẻ ở bảng Tuyển dụng, cho cả CV nhà tuyển dụng tự tải lên; người nhận điền sẵn (email tài khoản, hoặc email AI đọc trong CV, sửa được), nội dung chọn từ mẫu tin nhắn (N38); gửi từ Gmail hệ thống, Reply-To = email nhà tuyển dụng; chỉ chủ tin / ADMIN, giới hạn tần suất; lưu lịch sử email đã gửi trên thẻ (không lưu nội dung); chưa cấu hình SMTP thì ẩn.
- [x] **N38 🟢 ⏱~45p Mẫu tin nhắn cho ứng viên**: recruiter lưu mẫu (mời phỏng vấn, từ chối lịch sự, gửi offer) có chỗ điền `{ten}`, `{vi_tri}`, `{cong_ty}`; chọn mẫu khi đặt lịch phỏng vấn / gửi offer / loại (lời nhắn đi kèm thông báo cho ứng viên).
- [x] **N39 🟢 ⏱~30p Lưu việc làm**: ứng viên bấm lưu tin ở trang Việc làm, có bộ lọc "Việc đã lưu"; tin đã đóng / hết hạn vẫn hiện nhưng ghi rõ.
- [x] **T1 🟢 ⏱~15p Test nhập CV công khai vào phiên lọc** (chỗ N31 chưa có test).
- [x] **N32 🟡 ⏱~50p Đóng tin đúng cách** (bạn chọn 2026-11-28): đóng tin hiện tóm tắt người còn trong quy trình / offer đang chờ; chọn loại hết người còn lại (lý do `JOB_CLOSED`, báo ứng viên, offer tự rút) hoặc chỉ đóng; bảng của tin đã đóng chỉ xem (backend chặn chuyển bước, thêm người, đặt lịch, gửi offer); danh sách chọn tin mặc định ẩn tin đã đóng.- [ ] **N33 🟡 ⏱~40p Bảng Tuyển dụng là nơi quyết định duy nhất** (bạn chọn 2026-11-28): người đã vào bảng thì phiên lọc hiện bước trên bảng thay cho Shortlist / Loại, không đổi quyết định ở phiên lọc nữa (backend chặn), có nút "Mở trên bảng"; phía ứng viên đổi "Nhận offer" thành "Có offer".
- [x] **N30 🟡 ⏱~80p Nối Lọc hồ sơ với Tuyển dụng (phần A + B)** (bạn chọn 2026-11-27): A. Shortlist trong phiên thường = vào bảng Tuyển dụng luôn (cột Vào vòng trong); phiên ẩn danh vẫn dùng nút có xác nhận; bỏ Shortlist không rút khỏi bảng. B. Phiên chấm xong có thẻ "Bước tiếp": đưa N người điểm cao nhất vào bảng (tự Shortlist), mở bảng Tuyển dụng của tin. Phần C (đợt lọc của tin hiện trên trang Tuyển dụng + \"Lọc CV mới cho tin này\") làm 2026-11-28.- [x] **N31 🟡 ⏱~60p Ứng viên gợi ý → Lọc hồ sơ** (bạn chọn 2026-11-27): hành động chính trong Ứng viên gợi ý là "Đưa vào lọc hồ sơ" (chọn đợt lọc của tin hoặc tạo mới), AI chấm đầy đủ, chưa báo ứng viên; vẫn giữ "Mời ứng tuyển / Đưa vào tuyển dụng" ngay. Phiên lọc nhận thêm CV công khai.
- [x] **N28 🟡 ⏱~60p Ứng viên công khai CV cho nhà tuyển dụng** (bạn chọn 2026-11-27, phương án A): công tắc "Công khai cho nhà tuyển dụng" từng CV (mặc định tắt, chỉ bật khi READY); CV công khai hiện trong Ứng viên gợi ý của mọi recruiter (chỉ tên, skill, điểm); "Mời ứng tuyển" đưa vào bảng (gắn tài khoản + thông báo mời như F25), sau đó recruiter xem đầy đủ CV.- [ ] **N29 🟢 ⏱~30p Tên công ty trên tin tuyển dụng**: lấy từ "Công ty" trong hồ sơ recruiter đăng tin; hiện ở trang Việc làm, chi tiết tin, gợi ý việc làm.
- [x] **N26 🟡 ⏱~90p Gợi ý việc làm cho CV + ứng viên cho tin** (bạn chọn 2026-11-27): engine chấm skill / kinh nghiệm / học vấn (bỏ semantic, không gọi AI). Ứng viên: thẻ "Việc làm phù hợp với CV" ở trang Việc làm. Recruiter: nút "Ứng viên gợi ý" ở trang Tuyển dụng, thêm thẳng vào bảng.- [ ] **N27 🟡 ⏱~90p Dữ liệu demo sẵn** (bạn chọn 2026-11-27): profile `demo` nạp tài khoản, 30 CV đã phân tích sẵn (từ bộ A1), 10 tin, kết quả so khớp, thẻ pipeline ở nhiều bước; không gọi Gemini.
- [x] **N24 🟡 ⏱~75p Báo cáo tuyển dụng theo tin** (bạn chọn 2026-11-27): phễu (số người từng tới mỗi bước), số đang ở mỗi bước, thời gian trung bình mỗi bước, thời gian tới khi tuyển, nguồn ứng viên, lý do loại, offer gửi / nhận / từ chối. Lấy từ lịch sử bước, không gọi AI.- [ ] **N25 🟡 ⏱~65p Phiếu đánh giá phỏng vấn** (bạn chọn 2026-11-27): mỗi thẻ một phiếu (4 tiêu chí 1–5, đề xuất, nhận xét), chỉ recruiter thấy, hiện trong ngăn kéo thẻ và nhãn trên thẻ.

Danh sách này lấy từ lần review toàn dự án ngày 2026-11-16. Làm xong mục nào thì tick `[x]` và ghi lại vào `docs/process.md`.

Mã mục: `F` tính năng chưa ổn · `N` tính năng mới · `A` chất lượng AI screening · `C` trợ lý RAG · `P` hiệu năng · `R` roadmap còn lại.

Ký hiệu: 🔴 quan trọng/bảo mật · 🟡 nên làm · 🟢 nice-to-have

⏱ là thời gian ước lượng để Claude làm xong một mục, gồm đọc code, viết code, viết test và chạy `mvnw test` / `npm run build`.
- Sai số khoảng ±50%.
- Chưa tính thời gian bạn review, cũng như thời gian bạn tự chuẩn bị (CV mẫu, tài khoản cloud, API key).
- Mục có ➕ cần bạn chuẩn bị thêm những thứ đó.

---

## 1. Tính năng chưa ổn

- [x] **F1 🔴 ⏱~90p Điểm semantic dễ sai**
  - Vấn đề: `VectorStoreServiceImpl.calculateSimilarity` chỉ tìm top 100 tài liệu gần nhất. CV không nằm trong top đó thì nhận **0.5**, không có vector store thì nhận **0.7**. `SimpleVectorStore` lưu trong RAM nên restart là mất hết embedding, và điểm sai bị lưu vào DB và cache như kết quả hợp lệ.
  - Cách sửa: lưu embedding của CV/JD bền vững và tính similarity trực tiếp giữa đúng 2 tài liệu (CV, JD). Thiếu vector thì báo lỗi hoặc gắn cờ, không tự gán số.
  - ⚠️ Mục 0 của spec cấm tự viết hàm cosine và yêu cầu dùng Redis VectorStore của Spring AI. Hướng ưu tiên vì vậy là bật Redis VectorStore (Redis Stack đã có trong docker-compose) rồi search có filter `resumeId`. Nếu muốn tự tính cosine thì phải đổi spec trước.
- [x] **F2 🟢 ⏱~30p So khớp "project relevance" quá lỏng**
  - Logic đúng theo spec: `ScoringEngine` (khoảng dòng 288–306) đã lấy `technologies` từ experience/project.
  - Vấn đề: so khớp bằng `contains` hai chiều trên chuỗi, nên `java` khớp nhầm với `javascript`, và một chuỗi ngắn như `c` khớp với hầu hết mọi thứ.
  - Cách sửa: chuẩn hóa `technologies` qua `SkillService` (alias → canonical) rồi so sánh bằng ID. Bump `formula-version` khi đổi.
- [x] **F3 🔴 ⏱~20p `POST /api/matches/semantic-search` lộ CV người khác**
  - Vấn đề: CANDIDATE gọi được và nhận snippet CV của người khác.
  - Cách sửa: giới hạn cho RECRUITER/ADMIN và lọc theo owner. Bỏ việc log nguyên query.
- [x] **F4 🔴 ⏱~30p Recruiter xem được mọi match**
  - Vấn đề: `getMatchById` và `deleteMatch` chỉ kiểm tra quyền với CANDIDATE.
  - Cách sửa: recruiter chỉ được xem match thuộc screening hoặc JD của mình (Phase 8.1 của roadmap cũ).
- [x] **F5 🟡 ⏱~60p Talent Pool chưa đúng**
  - Vấn đề: recruiter chỉ thấy CV mình tự upload, không thấy CV của ứng viên đã apply vào JD của mình. Semantic search lấy top 50 trên toàn hệ thống rồi mới lọc owner, nên dễ ra rỗng. Lọc kỹ năng dùng `contains` trên JSON.
  - Cách sửa: truy vấn theo `resume_skills` kèm filter owner và ứng viên đã apply ngay trong lúc tìm kiếm.
- [x] **F6 🟡 ⏱~45p Batch screening**
  - Vấn đề: chạy tuần tự, không báo tiến độ x/N, luôn set `COMPLETED` dù có CV lỗi.
  - Cách sửa: lưu `processed/failed` vào task, thêm trạng thái `PARTIAL`.
- [x] **F7 🟡 ⏱~60p Audit log chưa dùng**
  - Vấn đề: bảng `audit_logs` đã có trong V1 nhưng chưa có entity hay service ghi vào.
  - Cách sửa: ghi log khi upload, xóa, shortlist/reject, export CSV.
- [x] **F8 🟡 ⏱~20p Lệch giữa schema và migration**
  - Vấn đề: bật cả `ddl-auto: update` lẫn Flyway.
  - Cách sửa: đổi `ddl-auto` sang `validate`.
- [ ] **F9 🟢 ⏱~30p Tài liệu và file thiếu**
  - Vấn đề: `README.md` trống, `docker-compose.yml` mount tới `data/init.sql` nhưng file không tồn tại.
  - Cách sửa: viết README (xem R4), tạo `init.sql` hoặc bỏ dòng mount.
- [x] **F10 🔴 ⏱~20p Bí mật trong repo**
  - Vấn đề: `db/seed/admin.sql` chứa email thật và mật khẩu `123456`, JWT secret có giá trị mặc định trong `application.yml`.
  - Cách sửa: chuyển sang biến môi trường, prod không có giá trị mặc định.
- [x] **F11 🟡 ⏱~90p Migration không được test**
  - Vấn đề: test chạy H2 và tắt Flyway.
  - Cách sửa: thêm integration test với Testcontainers (MySQL + Redis).
- [x] **F13 🔴 ⏱~20p `GET /api/matches/similarity` không kiểm tra quyền** (phát hiện khi làm G01)
  - Vấn đề: bất kỳ user nào đã đăng nhập cũng có thể truyền `resumeId`/`jdId` tùy ý và nhận về tên file CV, tiêu đề JD và điểm similarity của người khác. Có thể dò lần lượt từng ID.
  - Cách sửa: lấy CV qua `ResumeService.getResumeEntity` (đã có kiểm tra quyền), và kiểm tra quyền xem JD theo cách tương tự. Có thể gộp vào cùng service với F4.
- [x] **F14 🔴 ⏱~30p Recruiter xem và tải được CV của bất kỳ ai** (phát hiện khi làm G02)
  - Vấn đề: `ResumeServiceImpl.getResumeAndCheckViewPermission` cho mọi RECRUITER xem mọi CV. Nhờ đó `GET /resumes/{id}` (dữ liệu đã parse: tên, email…) và `GET /resumes/{id}/file` (file gốc) đều mở với bất kỳ recruiter nào chỉ cần dò ID.
  - Cách sửa: dùng chung quy tắc với F4. Recruiter chỉ xem được CV do mình sở hữu, hoặc CV đã apply vào JD của mình. Nên tách quy tắc này thành một component dùng chung cho resume và matching.
- [x] **F15 🟡 ⏱~20p `GET /jds/{id}` không kiểm tra quyền** (phát hiện khi làm G02)
  - Vấn đề: `JobDescriptionServiceImpl.getJobDescription` không kiểm tra gì, nên ai cũng đọc được JD riêng tư (JD candidate tự dán để match, JD đã CLOSED, JD gắn với screening của recruiter khác).
  - Cách sửa: cho phép khi user là chủ JD hoặc ADMIN, hoặc JD đang OPEN / là JD mẫu, hoặc user đã apply vào JD đó.
- [x] **F16 🟡 ⏱~10p Cột "Khớp một phần" hiển thị tên trống** (phát hiện khi làm G15–G18)
  - Vấn đề: backend trả `PartialMatch{jd, candidateHas}`, nhưng `types/match.type.ts` và `SkillsComparisonColumns` lại đọc `jdSkill`/`candidateSkill`, nên các dòng partial hiện trống.
  - Cách sửa: sửa type phía FE cho đúng tên field của backend.
- [x] **F17 🟡 ⏱~30p Skill ưu tiên có thể nặng hơn skill bắt buộc** (phát hiện khi làm G15–G18, nhờ simulator)
  - Vấn đề: thành phần Skill = 70% × tỉ lệ skill bắt buộc + 30% × tỉ lệ skill ưu tiên. Nếu JD có 4 skill bắt buộc và chỉ 1 skill ưu tiên, thì thêm skill ưu tiên đó được **+15 điểm**, còn thêm 1 skill bắt buộc chỉ được **+12 điểm**. Kết quả này ngược với trực giác.
  - Cách sửa (cần bạn chọn): (a) chia điểm theo từng skill, mỗi skill bắt buộc nặng gấp N lần skill ưu tiên; (b) giới hạn phần ưu tiên khi JD có ít skill ưu tiên; (c) giữ nguyên và ghi rõ trong README. Đổi công thức thì phải bump `formula-version`.
- [x] **F18 🟡 ⏱~30p Cache và rate limit Redis chưa từng chạy** (phát hiện khi làm G05)
  - Vấn đề: `RedisConfig` dùng `@ConditionalOnBean(RedisConnectionFactory)` trong `@Configuration` của app. Điều kiện này được xét trước khi autoconfig tạo `RedisConnectionFactory` nên luôn sai: log báo "RedisConnectionFactory is not available", cache match dùng RAM (mất khi restart, không chia sẻ giữa các instance) và rate limit không có Redis.
  - Cách sửa: bỏ `@ConditionalOnBean`, lấy `RedisConnectionFactory` qua `ObjectProvider` (Redis vẫn là tùy chọn), hoặc đưa bean vào auto-configuration riêng. Kiểm tra bằng boot thật với Redis Docker.
- [x] **F19 🟡 ⏱~30p Recruiter mở được CV gốc khi đang ẩn danh** (phát hiện khi làm G25)
  - Vấn đề: chế độ ẩn danh chỉ che dữ liệu trong kết quả screening; `GET /resumes/{id}` và `/file` vẫn trả tên, email, file gốc.
  - Cách sửa: chặn 2 endpoint này cho recruiter khi CV nằm trong screening ẩn danh của chính họ (kể cả CV họ tự upload).
- [x] **F20 🟡 ⏱~20p `/actuator/**` mở công khai** (phát hiện khi làm G46)
  - Vấn đề: `SecurityConfig` để `/actuator/**` trong danh sách không cần đăng nhập, nên ai cũng xem được `/actuator/metrics` (số token, độ trễ, tên các lời gọi AI) và chi tiết `/actuator/health` (`show-details: always`).
  - Cách sửa: chỉ để `/actuator/health` công khai (không kèm chi tiết, hoặc chi tiết chỉ khi đã đăng nhập); `/actuator/metrics` và `/actuator/info` chỉ cho ADMIN. Thêm test bảo mật.
- [x] **F21 🟡 ⏱~15p Recruiter không xóa được CV trong Kho ứng viên** (bạn báo 2026-11-18)
  - Vấn đề: Kho ứng viên của recruiter gồm CV tự tải lên **và** CV của ứng viên đã ứng tuyển vào JD của mình. Backend chỉ cho xóa CV mình sở hữu (đúng: CV ứng tuyển là dữ liệu của ứng viên), nhưng giao diện vẫn hiện nút xóa trên mọi thẻ, bấm thì báo "Bạn không có quyền xóa hồ sơ này".
  - Cách sửa (bạn chọn): CV không thuộc recruiter hiện nhãn "Đã ứng tuyển" và không có nút xóa (thẻ, modal CV, xóa hàng loạt chỉ xóa CV của mình). Bỏ ứng viên thì xóa hồ sơ ứng tuyển trong danh sách ứng viên của JD.
- [x] **F22 🔴 ⏱~20p Thêm ứng viên từ Kho vào phiên lọc báo thành công nhưng không thêm ai** (bạn báo 2026-11-18)
  - Vấn đề: import từ Kho ứng viên chỉ nhận CV recruiter sở hữu, nhưng Kho (và hộp "Thêm từ Kho ứng viên") hiện cả CV ứng viên đã ứng tuyển vào JD của recruiter. CV đó bị loại âm thầm (`acceptedFiles = 0`, không có batch task), còn giao diện vẫn báo "Đã thêm N" theo số đã chọn.
  - Cách sửa: import dùng cùng phạm vi với Kho (CV của mình hoặc CV đã ứng tuyển vào JD của mình, `hasApplicationWithResumeToOwner`); giao diện báo đúng số CV được nhận, không nhận CV nào thì báo lỗi trong hộp thoại. Kèm: tải CV lên phiên thì danh sách tải lại ngay (item tạo lúc upload), không đợi cả lô chạy xong.
- [x] **F23 🟡 ⏱~40p Pipeline: luật quanh bước Đã tuyển** (bạn chọn phương án B ngày 2026-11-19, sau khi thử N18)
  - Vấn đề: ô "Bước hiện tại" ghi "Đã tuyển (Chỉ thành Đã tuyển khi ứng viên nhận offer)" cả khi thẻ đang ở Đã tuyển; Đã tuyển chuyển tự do sang mọi bước (kể cả lùi về Mới ứng tuyển); loại sau khi tuyển thì ứng viên vẫn thấy "Bạn đã nhận offer này"; loại nhầm thì không đưa lại Đã tuyển được.
  - Cách sửa: câu nhắc khóa chỉ hiện khi Đã tuyển là bước muốn chuyển tới; Đã tuyển chỉ được chuyển sang Đã loại, qua bước chọn lý do (lý do mới `CANCELLED_AFTER_HIRE`, "Hủy sau khi tuyển"); Đã loại → Đã tuyển được nếu offer gần nhất đã được nhận; phía ứng viên ẩn "Bạn đã nhận offer này" khi đơn đã bị loại.
- [x] **F24 🟡 ⏱~40p Bảng Tuyển dụng: Đã tuyển chiếm chỗ, kéo vào Offer không gửi offer** (bạn báo 2026-11-19 sau khi thử, kèm ảnh)  - Vấn đề: cột Đã tuyển chiếm chỗ như một bước đang chạy; kéo ứng viên có tài khoản sang cột Offer chỉ đổi cột, không gửi offer, thẻ không cho biết; kéo vào Đã tuyển bị bật về mà không giải thích; cột hẹp làm tên và nguồn bị cắt.  - Cách sửa: bảng còn 5 cột đang chạy, Đã tuyển thành mục thu gọn (danh sách gọn, vẫn thả vào được) cạnh Đã loại; chuyển ứng viên có tài khoản sang Offer thì mở form gửi offer (gửi xong mới sang cột); thẻ ở Offer chưa có offer hiện "Chưa gửi offer"; kéo thẻ bị khóa qua Đã tuyển thì hiện lý do. Backend: cho gửi offer từ mọi bước còn chạy (trước chỉ Phỏng vấn / Offer).
- [x] **F12 🟢 ⏱~120+p Module dùng repository của module khác** (vi phạm quy tắc phụ thuộc ở mục 4 của spec)
  - Vấn đề:
- [x] **F25 🟡 ⏱~45p Thẻ thêm từ Kho / phiên lọc không gắn tài khoản ứng viên** (bạn chọn phương án A ngày 2026-11-19)  - Vấn đề: luật G103 chỉ gắn `candidate_id` khi ứng viên tự nộp, nên CV của một tài khoản ứng viên được recruiter thêm từ Kho bị coi như CV không có tài khoản: đưa thẳng vào Đã tuyển không cần offer, ứng viên không thấy đơn, không nhận thông báo; câu "Hồ sơ này đã kết thúc…" khó hiểu.  - Cách sửa: CV thuộc tài khoản ứng viên thì thẻ luôn gắn người đó (thêm từ Kho / phiên lọc cũng vậy), ứng viên thấy đơn với nhãn "Nhà tuyển dụng mời" và nhận thông báo `APPLICATION_INVITED`; ứng viên đã có thẻ khác trong tin thì báo đã có trong pipeline; V15 gắn tài khoản cho thẻ cũ; đổi câu ở khu Offer khi thẻ đã tuyển / đã loại.
    - `matching` gọi thẳng repository của resume, jd và skill.
    - `screening` gọi thẳng repository của jd, matching và resume.
- [x] **F26 🟢 ⏱~10p Ghi rõ thẻ có CV do nhà tuyển dụng tải lên** (bạn đồng ý 2026-11-19): thẻ và ngăn kéo ghi "CV tải lên bởi nhà tuyển dụng · không gắn tài khoản ứng viên: bạn tự ghi nhận kết quả", để không thắc mắc vì sao thẻ này vào thẳng Đã tuyển được còn thẻ ứng viên tự nộp thì không.
- [x] **F27 🟡 ⏱~20p Ứng viên nhận thông báo mỗi lần recruiter chuyển bước** (bạn báo 2026-11-25, chọn phương án A): recruiter hay kéo thẻ qua lại nên ứng viên nhận nhiều thông báo vô nghĩa. Giờ chỉ báo lần đầu vào Phỏng vấn và lần đầu bị loại (câu chung "chưa phù hợp", không lộ lý do); Offer có thông báo riêng; các bước khác ứng viên tự xem ở Đơn ứng tuyển.
- [x] **F28 🟢 ⏱~15p Mục Đã tuyển / Đã loại dài dần theo thời gian** (bạn báo 2026-11-25, chọn phương án A): không xóa người đã tuyển (hồ sơ tuyển dụng thật, có offer và lịch sử); hai mục thu gọn chỉ hiện 5 người mới vào bước gần nhất, kèm "Xem tất cả (n)" / "Thu gọn"; ô tìm kiếm vẫn lọc trên toàn bộ. Lưu trữ từng người (cần migration) để sau nếu thật sự cần.
    - `jd` gọi thẳng repository của auth, resume và screening.
    - `task` gọi thẳng repository của screening.
  - Cách sửa: không cần refactor cả loạt ngay. Khi sửa module nào thì chuyển các lời gọi đó sang service tương ứng. Code mới không được thêm vi phạm.

## 2. Tính năng mới

- [x] **N1 🔴 ⏱~150p What-If Simulator và nút "Tôi có kỹ năng này"**: chỉ tính lại bằng `ScoringEngine`, không tốn token Gemini và phản hồi tức thì.
  - Lý do cần: LLM hoặc từ điển alias có thể bỏ sót kỹ năng (khoảng 5–10%, ví dụ `RESTful APIs` với `REST API`), khiến kỹ năng ứng viên thật sự có bị xếp vào Missing. Ứng viên cũng muốn biết học thêm kỹ năng nào thì tăng nhiều điểm nhất.
  - **Claim:** trên `MatchResultPage`, mỗi tag ở cột Missing có nút `+ Tôi có kỹ năng này`. Bấm vào thì kỹ năng chuyển sang Matched, `ScoreCircle` và `ScoreBreakdownBars` chạy animation điểm mới, và lựa chọn override được lưu vào match.
  - **Simulator:** cho tick nhiều kỹ năng đang thiếu, mỗi kỹ năng hiện số điểm sẽ tăng thêm (ví dụ `[x] PostgreSQL (+5)`). Hiển thị `50 → 68 (+18)` và sắp các kỹ năng thiếu theo mức tăng điểm giảm dần.
  - Backend: `POST /api/matches/{id}/simulate` nhận `simulatedSkillIds` và trả về score cùng breakdown mới. `PATCH /api/matches/{id}/claim-skill` lưu override vào `match_results` (cần migration mới).
  - Frontend: sửa `SkillsComparisonColumns.tsx`, thêm widget hoặc drawer vào `MatchResultPage.tsx`.
- [x] **N2 🟡 ⏱~90p Gợi ý viết lại CV theo JD**: LLM viết lại từng bullet dựa trên danh sách kỹ năng còn thiếu mà engine đã tính.
- [x] **N3 🟡 ⏱~120p Recruiter tự chỉnh trọng số theo từng JD**: lưu weights riêng cho mỗi JD và đưa vào formula version.
- [x] **N4 🟡 ⏱~90p So sánh 2–3 ứng viên cạnh nhau** trong một screening.
- [x] **N5 🟡 ⏱~120p Pipeline ứng tuyển**: mở rộng `job_applications` hiện có (APPLIED/REVIEWING/SHORTLISTED/REJECTED) thêm INTERVIEW và OFFER, kèm thông báo cho ứng viên. Thông báo chỉ làm dạng in-app hoặc email, vì real-time nằm ngoài phạm vi (mục 2 của spec).
- [x] **N6 🟢 ⏱~120p ADMIN quản lý từ điển kỹ năng và alias**: `/api/admin/**` hiện chưa có endpoint nào.
- [x] **N7 🟢 ⏱~150p Đăng nhập Google OAuth và quên mật khẩu.**

### Tính năng tạo khác biệt (xem phần Định vị ở mục 1 của spec)

- [x] **N8 🔴 ⏱~90p Fit Report dùng chung cho hai phía**
  - Trước khi apply, ứng viên thấy đúng điểm và breakdown mà recruiter sẽ thấy.
  - Lúc apply thì gắn kèm match result vào `job_applications`, và recruiter xem ngay trong `JdApplicantsModal`.
  - Phụ thuộc: F4 (phân quyền match cho recruiter).
- [x] **N9 🔴 ⏱~150p Bằng chứng cho từng skill**
  - Mỗi skill matched hoặc partial kèm 1–2 đoạn trích từ CV làm bằng chứng, có độ mạnh theo 3 mức: chỉ liệt kê < dùng trong dự án < dùng trong công việc có số năm.
  - Làm sao: lúc parse CV, LLM trả thêm `evidence` (trích nguyên văn) cho mỗi skill. Code kiểm tra đoạn trích phải thật sự nằm trong `raw_text`, không có thì bỏ.
  - Nếu muốn độ mạnh bằng chứng ảnh hưởng tới điểm Skill thì phải bump `formula-version`.
- [x] **N10 🟡 ⏱~90p Lịch sử điểm theo phiên bản CV:** khi upload lại CV thì match lại với các JD đã từng match, và vẽ biểu đồ điểm theo thời gian (dạng "v1: 52 → v3: 78"). Làm sau N1.
- [x] **N11 🟡 ⏱~60p Sàng lọc ẩn danh:** công tắc trong screening để ẩn tên, email, ảnh, tên trường và giới tính. Chỉ hiện điểm, breakdown và bằng chứng. Ghi audit log mỗi lần bật/tắt (F7).
- [x] **N13 🟡 ⏱~35p Recruiter tải nhiều CV vào Kho ứng viên** (bạn yêu cầu 2026-11-17)
  - Vấn đề: trang Kho ứng viên không có nút upload; recruiter chỉ đưa CV vào kho qua batch screening hoặc khi ứng viên apply.
  - Cách làm: nút "Tải CV lên" mở modal upload nhiều file (tối đa 10 file mỗi lượt theo rate limit 10 lần/phút), upload lần lượt, chờ AI phân tích song song, trạng thái riêng từng file; xong thì tải lại danh sách.
- [x] **N14 🟡 ⏱~90p Ảnh đại diện** (bạn yêu cầu 2026-11-18)
  - Mọi người tải ảnh đại diện (JPG/PNG/WebP, tối đa 2MB, kiểm tra đúng định dạng ảnh), đổi hoặc xóa trong Cài đặt; ảnh hiện ở thanh trên.
  - Ứng viên có công tắc "Cho nhà tuyển dụng xem ảnh", **mặc định tắt** (bạn chọn). Recruiter chỉ thấy ảnh khi ứng viên bật và có quan hệ thật (ứng tuyển vào JD của mình / CV trong phiên không ẩn danh của mình). Phiên lọc hồ sơ bật ẩn danh (N11) thì luôn ẩn ảnh.
  - Chia: (a) backend: migration mới, API tải/xem/xóa ảnh, kiểm tra quyền xem, thêm URL ảnh vào DTO; (b) frontend: Cài đặt + hiện ảnh ở thanh trên, danh sách ứng viên của JD, bảng xếp hạng, ngăn kéo ứng viên, Kho ứng viên.
- [x] **N15 🟡 ⏱~45p Thống kê cho cả phiên lọc hồ sơ** (bạn chọn 2026-11-18)
  - Vấn đề: 4 ô số liệu (điểm TB, cao nhất) và thẻ Thống kê của trang chi tiết phiên chỉ tính trên 15 ứng viên của trang đang xem.
  - Cách làm: `GET /api/screenings/{id}/stats` tính trên cả phiên (match mới nhất của mỗi CV, bỏ CV chưa có điểm): điểm TB/cao/thấp, 5 khoảng điểm, TB từng thành phần (chỉ tính CV có thành phần đó), số quyết định. Không có tên/email nên dùng được cả khi ẩn danh.
- [x] **N16 🟡 ⏱~60p Trang Tổng quan** (bạn chọn 2026-11-19): trang đầu tiên sau đăng nhập (`/dashboard`, `/` chuyển về đây). Ứng viên: CV sẵn sàng, điểm cao nhất, số match, đơn ứng tuyển, kỹ năng nên học (gộp skill thiếu qua các match), match / đơn gần đây. Recruiter: tin đang mở, ứng viên ứng tuyển, phiên đang chạy, CV trong kho, phiên gần đây, tin nhiều ứng viên nhất. Chỉ dùng API có sẵn.
- [x] **N17 🟡 ⏱~45p Nhóm Quản trị cho ADMIN** (bạn chọn 2026-11-19): menu "Quản trị" (`/admin`, chỉ ADMIN): nút Reindex vector (trước phải gọi API qua Swagger) và Nhật ký hoạt động (API mới `GET /api/admin/audit-logs`, lọc theo hành động, phân trang, kèm email người thực hiện).
- [x] **N18 🔴 ⏱~360p Pipeline tuyển dụng** (bạn chọn 2026-11-19, thiết kế đầy đủ ở `docs/pipeline.md`): trang "Tuyển dụng" dạng bảng cột theo từng tin (Mới → Xem xét → Vòng trong → Phỏng vấn → Offer → Đã tuyển, Đã loại kèm lý do); nối phiên lọc và Kho ứng viên vào pipeline; offer hai chiều (ứng viên Nhận/Từ chối); lịch sử bước; thông báo cho cả recruiter. Đã chốt Q1–Q7 theo khuyến nghị (dừng ở Đã tuyển, offer có lương dạng chữ, bấm nút để đưa từ phiên lọc, làm mockup trước, phiên ẩn danh cho đưa sang kèm xác nhận, rút đơn = Đã loại, tự viết kéo-thả).
- [x] **N19 🟢 ⏱~90p Liên kết CV nhà tuyển dụng tải lên với tài khoản ứng viên (có xác nhận)** (để sau, chờ bạn chọn): CV có email trùng một tài khoản ứng viên thì ứng viên nhận câu hỏi "Nhà tuyển dụng X có CV mang email của bạn, đây có phải bạn?"; chỉ gắn thẻ vào tài khoản khi ứng viên xác nhận (không tự gắn theo email vì có thể lộ đơn / offer cho nhầm người).
- [x] **N20 🟡 ⏱~90p Lịch phỏng vấn** (bạn chọn 2026-11-26): một lịch cho mỗi thẻ pipeline (ngày giờ, hình thức ONLINE / ONSITE / PHONE, địa điểm hoặc link, lời nhắn), sửa được; đặt lịch thì thẻ tự sang Phỏng vấn; ứng viên nhận một thông báo `INTERVIEW_SCHEDULED` (không kèm thông báo đổi bước) và thấy lịch ở Đơn ứng tuyển; thẻ trên bảng hiện ngày phỏng vấn.
- [x] **N21 🟡 ⏱~75p So khớp bằng link tin tuyển dụng** (bạn chọn 2026-11-27): hộp thoại So khớp mới có ô dán link + "Lấy nội dung"; backend tải trang (chỉ http/https, chặn địa chỉ nội bộ, giới hạn thời gian / dung lượng / chuyển hướng, rate limit), lấy chữ bằng Tika, điền vào ô JD để người dùng xem lại; trang chặn / cần đăng nhập thì báo tự copy. Kèm sửa hướng dẫn bookmarklet (thẻ lên đầu trang, 3 bước, nút sao chép mã).
- [x] **N22 🟡 ⏱~30p Báo rõ khi AI hết lượt** (bạn chọn 2026-11-27): Gemini 429 hết hạn mức ngày → `ErrorCode.AI_QUOTA_EXHAUSTED` (1026, HTTP 429) ngay, không thử lại; viết lại CV không nuốt lỗi này; FE hiện thông báo chung một lần ở mọi màn hình.- [x] **N23 🟡 ⏱~30p Lưu kết quả AI để bấm lại không tốn lượt** (bạn chọn 2026-11-27): gợi ý viết lại CV lưu ở `match_results.rewrite_suggestions` (V19), bấm lại trả bản lưu, "Thử lại" mới gọi AI; "Lấy nội dung" từ cùng link trong 24 giờ trả kết quả cũ (bộ nhớ đệm RAM `RecentCache`).
- [x] **N12 🟢 ⏱~60p Chấm điểm JD trên web khác:** bookmarklet gửi text JD đang mở sang Screenly, rồi hiện điểm và skill còn thiếu. Bản đầu dùng `POST /jds` sẵn có, chưa cần làm extension.

## 2b. Nâng cấp AI screening (A*)

Phải đo được trước rồi mới sửa: không có bộ dữ liệu chuẩn thì không biết mình đang làm tốt lên hay tệ đi.

- [x] **A1 🔴 ⏱~120p ➕ Bộ dữ liệu chuẩn và khung đánh giá** (gộp với R1)
  - Chuẩn bị khoảng 30 CV đa dạng (fresher, 3 năm, đổi ngành, 2 cột, tiếng Việt/Anh, skill viết sai chính tả) và 10 JD. Mỗi bộ có sẵn đáp án: skill đúng, số năm kinh nghiệm, trình độ học vấn, và thứ hạng mong đợi trong mỗi JD.
  - Viết test đánh giá (chạy tay, không chạy trong CI vì gọi Gemini thật) đo các chỉ số:
    - Precision/recall của bóc tách skill.
    - Sai số số năm kinh nghiệm.
    - Độ ổn định: chạy 3 lần cùng một CV phải ra cùng một kết quả.
    - Tương quan thứ hạng với đáp án (Spearman).
  - Kết quả mỗi lần chạy ghi vào `process.md`. Đây chính là số liệu cho R5.
- [x] **A2 🔴 ⏱~10p Log làm lộ CV:** `SpringAiLlmClient.extractJson` ghi nguyên `rawResponse` ra log khi parse lỗi, và response này chứa dữ liệu CV. Cách sửa: chỉ log độ dài và loại lỗi.
- [x] **A3 🔴 ⏱~20p Cấu hình model và độ ổn định**
  - Comment trong `PromptTemplates` ghi "temperature 0" nhưng `application.yml` chưa hề đặt `temperature`. Cách sửa: đặt `temperature: 0` cho bước extraction và khoảng 0.3 cho bước explanation.
  - `.env.example` vẫn dùng `gemini-1.5-flash`, còn code mặc định là `gemini-2.5-flash`. Kiểm tra lại model nào còn được hỗ trợ (dòng 1.5 nhiều khả năng đã ngừng), rồi thống nhất dùng một model.
  - Kiểm tra `text-embedding-004` so với `gemini-embedding-001`. Đổi model embedding thì phải đổi số chiều và index lại toàn bộ.
- [x] **A4 🟡 ⏱~45p Structured output chuẩn:** hiện chỉ nhét chỉ dẫn format vào prompt rồi cắt bỏ khung ```` ```json ````. Cách sửa: dùng `.entity(Class)` của Spring AI kèm JSON mode hoặc response schema của Gemini (endpoint OpenAI-compatible hỗ trợ `response_format`). Khi parse lỗi thì retry một lần, gửi kèm thông báo lỗi để LLM tự sửa.
- [x] **A5 🟡 ⏱~90p Chia CV thành chunk theo section trước khi embed:** hiện cả CV được embed thành một vector, nên CV dài dễ bị cắt bớt (giới hạn token của model embedding) và bị loãng nghĩa. Cách sửa: chia theo section, rồi tính semantic score bằng max/avg trên các chunk. Đổi cách tính thì bump `formula-version`. Phụ thuộc F1. Làm nền cho C2 và N9.
- [x] **A6 🟡 ⏱~60p Skill "Unmapped" làm bẩn từ điển:** `SkillServiceImpl.normalizeSkill` tự tạo skill mới cho mọi tên chưa biết, nên lỗi chính tả như `Postgress` thành một skill riêng và không bao giờ khớp với PostgreSQL. Cách sửa:
  - Trước khi tạo mới, thử fuzzy match (khoảng cách chỉnh sửa ≤ 2 sau khi chuẩn hóa) hoặc so embedding với các skill đã có.
  - Đưa skill unmapped vào hàng chờ duyệt cho admin (N6), thay vì để nó thành skill chính thức.
- [x] **A7 🟡 ⏱~45p Explanation chung chung:** LLM hiện chỉ nhận danh sách tên skill, nên lời khuyên thường na ná nhau. Cách sửa: gửi kèm bằng chứng (N9), trọng số của từng skill còn thiếu và yêu cầu số năm. Guardrail vẫn giữ nguyên.
- [x] **A8 🟡 ⏱~60p Trích xuất PDF khó** (bố cục 2 cột, PDF scan): đánh dấu chất lượng text sau Tika (tỉ lệ ký tự lạ, độ dài quá ngắn). Text quá ngắn thì báo người dùng ngay thay vì để LLM đoán. Tùy chọn: dùng Gemini đọc thẳng PDF (multimodal) làm phương án dự phòng.
- [x] **A9 🟢 ⏱~45p Đo chi phí và độ trễ:** dùng Micrometer đếm token, độ trễ và số lần retry cho mỗi loại lời gọi AI, xem qua `/actuator/metrics`.

## 2c. Trợ lý AI RAG (C*), thiết kế ở mục 16 của spec

Điều kiện tiên quyết: F1 (Redis VectorStore), A5 (chunking) và F3/F4 (phân quyền đúng).

- [ ] **C1 🟡 ⏱~150p Nền tảng chatbot:** `assistant` module mới gồm `ChatClient`, `ChatMemory` lưu trong DB (migration mới), endpoint `POST /api/assistant/chat` stream bằng SSE, rate limit, và UI dạng khung chat nổi trên `MainLayout`.
- [ ] **C2 🟡 ⏱~90p Retrieval có kiểm tra quyền:** `RetrievalAugmentationAdvisor` với filter expression do server gắn vào (`ownerId`, `screeningId`, `type`). Bắt buộc có test chứng minh user A không bao giờ lấy được chunk của user B.
- [ ] **C3 🟡 ⏱~120p Tool calling cho câu hỏi có cấu trúc:** các `@Tool` bọc service sẵn có, gồm tìm ứng viên theo skill/số năm, lấy breakdown của một match, simulate (dùng chung với N1), và liệt kê JD đang mở hợp nhất. Mọi con số đều phải lấy từ tool.
- [ ] **C4 🟡 ⏱~60p Trích dẫn và từ chối khi không có dữ liệu:** mỗi ý trong câu trả lời gắn nguồn kiểu `[CV #12 · Dự án]`, và FE hiển thị được nguồn. Không đủ dữ liệu thì trả lời "Không có trong dữ liệu".
- [ ] **C5 🟢 ⏱~60p Trợ lý cho candidate:** giải thích điểm, gợi ý job đang mở hợp nhất, trả lời "nên học gì trước".
- [ ] **C6 🟢 ⏱~60p Trợ lý cho recruiter:** hỏi đáp trong một screening, so sánh ứng viên (dùng chung logic với N4).
- [ ] **C7 🟡 ⏱~90p Bộ đánh giá RAG:** khoảng 50 câu hỏi mẫu kèm nguồn đúng. Đo recall@5, tỉ lệ trích dẫn đúng, faithfulness, tỉ lệ từ chối đúng, và số lần lộ dữ liệu (bắt buộc = 0). Dùng chung khung đánh giá với A1.

## 2d. Rebuild giao diện (U*), chốt ngày 2026-11-18

Hướng đã duyệt (mockup: https://claude.ai/artifact/GFC1s4ksjnYrYSHUdZdTsN): tông matcha của app hiện tại, phẳng, rộng hết màn hình, bỏ khung kính/nền mờ; tự viết component trên Tailwind (không thêm thư viện); làm lại menu (U7) nhưng **giữ "Khám phá việc làm" cho recruiter**. Chỉ thay lớp hiển thị; services, types, store, i18n, routing giữ nguyên.

- [x] **U1 🔴 ⏱~30p Design tokens:** thang matcha 50–900 (`#1d522e` là màu chính, `#c8eac2` là 200), màu nền/chữ/viền, thang chữ (nhỏ nhất 12px), 3 mức bo góc, nền app phẳng; bật lại focus bàn phím (`outline: none !important` đang tắt toàn cục).
- [x] **U2 🔴 ⏱~90p Bộ component dùng chung** (`src/ui/`): (a) Button, IconButton, Input, Textarea, Select, Field, Toggle; (b) Card, Badge, Tabs, Modal, Drawer, ConfirmDialog, Table, PageHeader, EmptyState, Skeleton, Avatar.
- [x] **U3 🔴 ⏱~45p Khung app:** sidebar dùng chung (icon cho mọi mục, thu gọn được), thanh trên (ngôn ngữ, menu tài khoản), bản mobile (sidebar thành ngăn kéo); bỏ khung kính.
- [x] **U4 🟡 ⏱~45p Đăng nhập / Đăng ký** chia đôi màn hình; nút đăng nhập demo chỉ ở dev.
- [x] **U5 🟡 ⏱~40p Cài đặt** có menu con; bỏ công tắc thông báo giả.
- [x] **U6 🟡 ⏱~540p Từng trang** (chia a–k trong bảng nhóm).
- [x] **U7 🟡 Menu và luồng mới:** ứng viên: CV của tôi · Việc làm · Kết quả match ("So khớp mới" thành nút trên CV/JD); recruiter: Tin tuyển dụng · Lọc hồ sơ · Kho ứng viên · Khám phá việc làm (giữ). Làm trong U3 (menu) và U6f (gộp luồng).
- [x] **U8 🟢 ⏱~30p Dọn dẹp:** xóa style cũ, không còn mã màu viết tay, rà i18n và mobile.

## 3. Hiệu năng

- [x] **P1 🔴 ⏱~60p Gọi LLM/embedding trong `@Transactional`**: xảy ra ở bước tạo JD và `matchResumeWithJdInternal`, làm giữ connection DB nhiều giây (pool chỉ có 10). Cách sửa: gọi AI bên ngoài transaction, chỉ mở transaction ngắn lúc lưu.
- [x] **P2 🟡 ⏱~45p Embed lại JD mỗi lần match**: batch 50 CV thì embed cùng một JD 50 lần. Cách sửa: lưu vector JD và dùng lại.
- [x] **P3 🟡 ⏱~60p Tạo JD đồng bộ**: request chờ LLM xong mới trả về. Cách sửa: chuyển sang async và cho frontend poll task.
- [x] **P4 🟡 ⏱~75p Phân trang trong RAM**: `getScreeningResults`, `searchTalentPool` và `/matches/me` load hết dữ liệu rồi mới lọc. Cách sửa: filter, sort, limit bằng SQL (đã có index `jd_id, score`).
- [x] **P5 🟡 ⏱~45p Batch tuần tự**: dùng executor riêng cho batch, chạy song song có giới hạn 2–4 để tránh dính rate limit của Gemini.
- [x] **P6 🟡 ⏱~20p Không lazy load route**: dùng `React.lazy` cho từng page, nhất là các trang có recharts.
- [x] **P7 🟢 ⏱~90p `ScreeningDetailPage.tsx` dài 1569 dòng**: tách component, thêm `useMemo`/`memo`, đổi `setInterval` sang `refetchInterval` của React Query.

## 4. Còn lại từ roadmap cũ (Phase 8–9)

Phase 0–7 đã xong. Phase 8.1 đã có trong F3/F4, Phase 8.3 đã có trong F7.

- [ ] **R1 🟡 ⏱~60p ➕ Dữ liệu mẫu (làm chung với A1):** tạo `data/samples` với khoảng 10 CV (PDF, DOCX) và 5 JD, rồi test thủ công toàn bộ luồng qua Swagger (`/docs`), gồm phân quyền giữa các role và upload file giả mạo định dạng.
- [ ] **R2 🟡 ⏱~60p Docker production:**
  - Dockerfile backend multi-stage, chạy JVM với `-XX:MaxRAMPercentage=75.0`.
  - Dockerfile frontend build ra static file, serve bằng Nginx.
  - `docker-compose.prod.yml` chạy cả hệ thống bằng 1 lệnh.
- [ ] **R3 🟢 ⏱~60p ➕ Deploy demo:** backend lên Render, Railway hoặc Fly.io; frontend lên Vercel, Netlify hoặc Cloudflare Pages; MySQL và Redis trên cloud (Aiven, Upstash hoặc TiDB).
- [ ] **R4 🟡 ⏱~60p README đầy đủ:**
  - Sơ đồ kiến trúc và ERD (Mermaid).
  - Công thức tính điểm và cơ chế chống hallucination.
  - ADR giải thích các lựa chọn: vì sao dùng `@Async` thay vì Kafka, chọn vector store nào.
  - Hướng dẫn chạy dự án bằng 1 lệnh.
  - Ảnh chụp màn hình hoặc GIF demo.
- [x] **R5 🟢 ⏱~45p Đo số liệu để ghi vào CV:**
  - Thời gian xử lý 1 CV so với batch 50 CV.
  - Độ chính xác bóc tách kỹ năng.
  - Cache hit rate và độ trễ trước/sau khi có cache.
  - Số lượng test và coverage.

## 5. Nhóm giao việc (mỗi nhóm ≤ 45 phút)

Cách dùng:
- Giao việc bằng mã nhóm, ví dụ "làm G01" hoặc "làm G01–G03".
- Thứ tự các nhóm chính là thứ tự ưu tiên.
- Mục nào lớn hơn 45 phút được tách thành các phần `a`, `b`, `c`…; mỗi phần nằm trong một nhóm riêng.
- **Hiệu chỉnh ⏱ (2026-11-16):** sau G01–G02c, thời gian thực tế chỉ bằng khoảng 1/4–1/5 ước lượng. Vì vậy cột ⏱ của bảng này đã được **giảm khoảng một nửa** cho các nhóm thuần backend, chỉ sửa lỗi/tối ưu và không có ➕ (G04, G06, G09, G13, G29–G31, G33, G34, G36, G37, G40–G42, G44, G46, G74). Các nhóm có giao diện, tính năng mới, RAG, deploy hoặc ➕ thì giữ nguyên. Nhãn ⏱ ở mục 1–4 vẫn là ước lượng gốc.
- Nhóm xong thì tick ở bảng này. Một mục (ví dụ F1) chỉ được tick ở các mục 1–4 khi **tất cả** các phần của nó đã xong.
- Cột "Cần trước" ghi các nhóm phải xong trước. Mục có ➕ cần bạn chuẩn bị thêm.
- F12 (chuyển lời gọi repository chéo module sang service) không có nhóm riêng: sửa module nào thì làm luôn phần F12 của module đó.

### Giai đoạn 1: Quick wins (bảo mật + cấu hình), ~210p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [x] | G01 | **F3** khóa `semantic-search` chỉ cho recruiter/admin và lọc theo owner · **F10** chuyển email/mật khẩu admin seed và JWT secret sang env | 40 | |
| [x] | G01b | **F13** kiểm tra quyền cho `GET /matches/similarity` | 20 | |
| [x] | G02 | **F4** recruiter chỉ xem/xóa match thuộc screening/JD của mình · **A2** bỏ log raw response của LLM | 40 | |
| [x] | G02b | **F14** recruiter chỉ xem/tải CV của mình hoặc của ứng viên đã apply | 30 | |
| [x] | G02c | **F15** kiểm tra quyền xem JD | 20 | |
| [x] | G02d | **F16** sửa tên field `PartialMatch` ở FE · **F17** sửa trọng số skill ưu tiên/bắt buộc (cần bạn chọn phương án a/b/c) | 40 | |
| [x] | G03 | **F8** `ddl-auto: validate` (cần MySQL chạy) · **A3** temperature, thống nhất model chat/embedding · thử `LLM_STRUCTURED_OUTPUT=json_schema` (hoặc `json_object`) với Gemini thật và bật nếu chạy ổn (phần còn lại của A4) | 40 | ➕ Docker, API key |
| [x] | G04 | **P6** lazy load route · **F1a** gỡ điểm giả 0.5/0.7, thiếu vector thì đánh dấu semantic "không áp dụng" | 20 | |

### Giai đoạn 2: Nền móng AI, ~385p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [x] | G05 | **F1b** bật Redis VectorStore, tính semantic score bằng filter `resumeId` | 45 | G04, ➕ Redis (Docker) |
| [x] | G06 | **P1a** đưa embedding/LLM ra khỏi transaction trong `matchResumeWithJdInternal` | 20 | |
| [x] | G07 | **P1b** tương tự cho bước tạo JD · **F1c** endpoint/job index lại CV và JD cũ vào Redis | 45 | G05, ➕ Redis (Docker) |
| [x] | G08 | **P2** lưu và dùng lại vector JD | 45 | G05, ➕ Redis (Docker) |
| [x] | G09 | **A4** structured output chuẩn + retry kèm thông báo lỗi | 25 | |
| [x] | G10 | **A1a** định dạng bộ dữ liệu chuẩn (đáp án skill, số năm, học vấn, thứ hạng) + loader | 45 | ➕ khoảng 30 CV + 10 JD |
| [x] | G11 | **A1b** runner đánh giá bóc tách: precision/recall skill, sai số số năm, độ ổn định qua 3 lần chạy | 45 | G10 |
| [x] | G12 | **A1c** chỉ số xếp hạng (Spearman) + xuất báo cáo · ~~**R1a** sắp xếp `data/samples`~~ (dữ liệu nằm ở `backend/src/test/resources/eval`; PDF/DOCX mẫu + test tay Swagger để G68) | 45 | G11 |
| [x] | G13 | **A5a** chia CV/JD thành chunk theo section + test | 25 | G05 |
| [x] | G14 | **A5b** index chunk, semantic score = max/avg trên các chunk, bump `formula-version` | 45 | G13, ➕ Redis (Docker) |

### Giai đoạn 3: Điểm nhấn sản phẩm, ~575p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [x] | G15 | **N1a** `POST /matches/{id}/simulate` (gọi ScoringEngine) + test | 45 | |
| [x] | G16 | **N1b** migration lưu override + `PATCH /matches/{id}/claim-skill` | 40 | G15 |
| [x] | G17 | **N1c** FE widget simulator (tick skill, hiện điểm cộng thêm, sắp theo mức tăng điểm) | 45 | G15 |
| [x] | G18 | **N1d** FE nút "Tôi có kỹ năng này" + animation điểm + i18n | 25 | G16 |
| [x] | G19 | **N9a** schema parse thêm `evidence`, prompt, kiểm tra đoạn trích có nằm trong `raw_text` | 45 | G09 |
| [x] | G20 | **N9b** độ mạnh bằng chứng (liệt kê / dự án / công việc), lưu vào breakdown | 45 | G19 |
| [x] | G21 | **N9c** FE hiển thị bằng chứng ở cột skill | 45 | G20 |
| [x] | G22 | **N8a** gắn match result vào `job_applications`, API cho recruiter xem | 45 | G02 |
| [x] | G23 | **N8b** FE Fit Report trước khi apply + trong `JdApplicantsModal` | 45 | G22 |
| [x] | G24 | **A7** explanation dùng bằng chứng + trọng số skill còn thiếu | 45 | G20 |
| [x] | G25 | **N11a** chế độ ẩn danh trong screening: che thông tin trong response | 35 | |
| [x] | G26 | **N11b** FE công tắc ẩn danh + i18n | 25 | G25 |
| [x] | G27 | **N10a** match lại khi upload CV mới + API lịch sử điểm | 45 | |
| [x] | G28 | **N10b** FE biểu đồ điểm theo phiên bản CV | 45 | G27 |

### Giai đoạn 4: Chất lượng hệ thống, ~600p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [x] | G29 | **F6** batch báo tiến độ x/N + trạng thái `PARTIAL` | 25 | |
| [x] | G30 | **P5** executor riêng cho batch, chạy song song 2–4 | 25 | G29 |
| [x] | G31 | **P3a** tạo JD async, trả về `taskId` | 20 | G07 |
| [x] | G32 | **P3b** FE poll task khi tạo JD · **F2** so khớp project relevance bằng ID skill | 45 | G31 |
| [x] | G33 | **P4a** kết quả screening: filter/sort/phân trang bằng SQL | 25 | |
| [x] | G34 | **F5a** talent pool truy vấn theo `resume_skills` + owner + ứng viên đã apply | 25 | |
| [x] | G35 | **P4b** phân trang talent pool và `/matches/me` · **F5b** chỉnh FE talent pool | 45 | G34 |
| [x] | G36 | **F7a** entity/service `AuditLog` | 15 | |
| [x] | G37 | **F7b** ghi audit cho upload, xóa, shortlist/reject, export, bật ẩn danh | 15 | G36 |
| [x] | G38 | **F11a** cài Testcontainers (MySQL + Redis) + test chạy Flyway migration | 45 | |
| [x] | G39 | **F11b** integration test upload → task → READY | 45 | G38 |
| [x] | G40 | **A6a** fuzzy match skill trước khi tạo skill unmapped | 20 | |
| [x] | G41 | **N6a** API admin: CRUD skill, alias, relation | 25 | |
| [x] | G42 | **N6b + A6b** hàng chờ duyệt skill unmapped (API) | 20 | G40, G41 |
| [x] | G43 | **N6c** FE trang admin quản lý skill | 45 | G42 |
| [x] | G44 | **A8a** đánh giá chất lượng text sau Tika, báo sớm nếu text quá kém | 15 | |
| [x] | G45 | **A8b** dùng Gemini đọc thẳng PDF làm phương án dự phòng | 30 | G44 |
| [x] | G90 | **F18** sửa `RedisConfig` để cache match và rate limit thật sự dùng Redis | 30 | ➕ Redis (Docker) |
| [x] | G93 | **F20** khóa `/actuator/**`: health công khai không kèm chi tiết, metrics/info chỉ ADMIN | 20 | |
| [x] | G100 | **N16** trang Tổng quan cho ứng viên và recruiter | 60 | |
| [x] | G101 | **N17** nhóm Quản trị: nút Reindex + Nhật ký hoạt động (API mới) | 45 | |
| [x] | G98 | **N14c** ảnh chủ CV ở Kho ứng viên (và hộp thêm từ Kho trong phiên) | 15 | G95 |
| [x] | G99 | **N15** API thống kê cả phiên lọc + 4 ô số liệu và thẻ Thống kê dùng số cả phiên | 45 | |
| [x] | G97 | **F22** thêm ứng viên từ Kho vào phiên: nhận CV đã ứng tuyển, báo đúng số CV được thêm | 20 | |
| [x] | G94 | **F21** Kho ứng viên: ẩn nút xóa trên CV ứng viên đã ứng tuyển (không thuộc recruiter) | 15 | |
| [x] | G95 | **N14a** ảnh đại diện: migration, API tải/xem/xóa, quyền xem, URL ảnh trong DTO | 45 | |
| [x] | G96 | **N14b** ảnh đại diện: Cài đặt + hiện ảnh ở thanh trên, ứng viên, bảng xếp hạng, kho | 45 | G95 |
| [x] | G95 | **N14a** ảnh đại diện: migration, API tải/xem/xóa, quyền xem, URL ảnh trong DTO | 45 | |
| [x] | G96 | **N14b** ảnh đại diện: Cài đặt + hiện ảnh ở thanh trên, ứng viên, bảng xếp hạng, kho | 45 | G95 |
| [x] | G92 | **N13** nút + modal tải nhiều CV trong Kho ứng viên | 35 | |
| [x] | G91 | **F19** chặn recruiter xem CV / file gốc khi screening đang ẩn danh | 30 | G25 |
| [x] | G46 | **A9** metrics token, độ trễ, số lần retry (Micrometer) | 25 | |
| [x] | G47 | **P7a** tách `ScreeningDetailPage` thành các component | 45 | |
| [x] | G48 | **P7b** `refetchInterval` + memo cho `ScreeningDetailPage` | 45 | G47 |

### Giai đoạn 5: Trợ lý RAG, ~635p (cần G02, G05, G14)

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [ ] | G49 | **C1a** module `assistant`, migration ChatMemory, endpoint chat (chưa stream) | 45 | G14 |
| [ ] | G50 | **C1b** stream bằng SSE + rate limit | 40 | G49 |
| [ ] | G51 | **C1c** FE khung chat nổi | 45 | G49 |
| [ ] | G52 | **C1d** FE hiển thị câu trả lời dạng stream + i18n | 25 | G50, G51 |
| [ ] | G53 | **C2a** retrieval advisor + filter quyền do server gắn | 45 | G49 |
| [ ] | G54 | **C2b** test cách ly dữ liệu (user A không lấy được chunk của user B) | 45 | G53 |
| [ ] | G55 | **C3a** tool: tìm ứng viên theo skill/số năm, lấy breakdown của match | 45 | G53 |
| [ ] | G56 | **C3b** tool: simulate, JD hợp nhất + giới hạn tool theo role | 45 | G55, G15 |
| [ ] | G57 | **C3c** test cho các tool | 30 | G56 |
| [ ] | G58 | **C4a** backend trích dẫn nguồn + từ chối khi không có dữ liệu | 35 | G53 |
| [ ] | G59 | **C4b** FE hiển thị nguồn trích dẫn | 25 | G58 |
| [ ] | G60 | **C7a** bộ khoảng 50 câu hỏi kèm nguồn đúng + runner | 45 | G58, G10 |
| [ ] | G61 | **C7b** đo recall@5, trích dẫn đúng, faithfulness, từ chối đúng, số lần lộ dữ liệu | 45 | G60 |
| [ ] | G62 | **C5a** cấu hình prompt/tool cho trợ lý candidate | 30 | G56 |
| [ ] | G63 | **C5b** FE điểm vào trợ lý candidate (từ MatchResult, ExploreJobs) | 30 | G62 |
| [ ] | G64 | **C6a** cấu hình trợ lý recruiter theo phạm vi screening | 30 | G56 |
| [ ] | G65 | **C6b** FE trợ lý trong `ScreeningDetailPage` | 30 | G64 |

### Giai đoạn 6: Ra mắt, ~315p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [ ] | G66 | **R2a** Dockerfile backend multi-stage · **R2b** Dockerfile frontend + Nginx | 45 | |
| [ ] | G67 | **R2c** `docker-compose.prod.yml` | 20 | G66 |
| [x] | G68 | **R1b** checklist test tay qua Swagger (phân quyền, file giả mạo) | 30 | G12 |
| [ ] | G69 | **R3a** deploy backend + MySQL/Redis cloud | 30 | G67, ➕ tài khoản cloud |
| [ ] | G70 | **R3b** deploy frontend | 30 | G69 |
| [ ] | G71 | **R4a** README: kiến trúc, ERD, công thức điểm, chống hallucination | 30 | |
| [ ] | G72 | **R4b** README: ADR, hướng dẫn chạy, ảnh demo · **F9** sửa mount `init.sql` | 40 | G71 |
| [x] | G73 | **R5** đo số liệu cho CV (dùng runner A1) | 45 | G12 |
| [x] | G74 | **N12a** ~~endpoint + CORS~~ không cần: bookmarklet mở Screenly với JD trong phần # (không gọi API chéo trang, không đụng CORS) | 15 | |
| [x] | G75 | **N12b** script bookmarklet + trang hướng dẫn | 30 | G74 |

### Giai đoạn 8: Rebuild giao diện (U*), ~840p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [x] | U1 | **U1** design tokens matcha, nền phẳng, focus bàn phím | 30 | |
| [x] | U2a | **U2a** Button, IconButton, Input, Textarea, Select, Field, Toggle | 45 | U1 |
| [x] | U2b | **U2b** Card, Badge, Tabs, Modal, Drawer, ConfirmDialog, Table, PageHeader, EmptyState, Skeleton, Avatar | 45 | U1 |
| [x] | U3 | **U3** khung app: sidebar dùng chung + icon, thanh trên, mobile, menu U7 | 45 | U2a, U2b |
| [x] | U4 | **U4** Đăng nhập + Đăng ký | 45 | U2a |
| [x] | U5 | **U5** Cài đặt | 40 | U3 |
| [x] | U6a | **U6a** CV của tôi + modal upload | 45 | U3 |
| [x] | U6b | **U6b** modal CV đã phân tích + xem trước PDF | 45 | U2b |
| [x] | U6c | **U6c** Việc làm (khám phá, JD, ứng tuyển, Fit Report) | 45 | U3 |
| [x] | U6d | **U6d** Kết quả match phần 1: điểm, breakdown, skill + bằng chứng | 45 | U3 |
| [x] | U6e | **U6e** Kết quả match phần 2: What-If, lịch sử điểm, giải thích AI | 45 | U6d |
| [x] | U6f | **U6f** Lịch sử match + gộp luồng "So khớp mới" (U7) | 45 | U6a, U6c |
| [x] | U6g | **U6g** Tin tuyển dụng + danh sách ứng viên | 45 | U3 |
| [x] | U6h | **U6h** Lọc hồ sơ: danh sách + tạo phiên | 45 | U3 |
| [x] | U6i | **U6i** Chi tiết lọc hồ sơ phần 1: bảng xếp hạng, số liệu, ẩn danh | 45 | U6h |
| [x] | U6j | **U6j** Chi tiết lọc hồ sơ phần 2: drawer ứng viên, upload hàng loạt, import | 45 | U6i |
| [x] | U6k | **U6k** Kho ứng viên | 45 | U3 |
| [x] | U8 | **U8** dọn style cũ, rà i18n + mobile | 30 | U6* |

### Giai đoạn 7: Tính năng còn lại, ~570p

| ✓ | Nhóm | Phần việc | ⏱ | Cần trước |
| --- | --- | --- | --- | --- |
| [x] | G76 | **N2a** API gợi ý viết lại bullet CV (có guardrail) | 45 | G20 |
| [x] | G77 | **N2b** FE hiển thị gợi ý viết lại CV | 45 | G76 |
| [x] | G78 | **N3a** migration lưu trọng số riêng cho từng JD + validate | 45 | |
| [x] | G79 | **N3b** ScoringEngine dùng trọng số theo JD + formula version | 45 | G78 |
| [x] | G80 | **N3c** FE chỉnh trọng số (làm ở danh sách Tin tuyển dụng, áp cho tin đã tạo) | 30 | G79 |
| [x] | G81 | **N4a** API so sánh 2–3 ứng viên | 45 | |
| [x] | G82 | **N4b** FE màn so sánh ứng viên | 45 | G81 |
| [x] | G83 | **N5a** thêm trạng thái INTERVIEW/OFFER + API đổi trạng thái | 45 | |
| [x] | G84 | **N5b** thông báo in-app (bảng + API) | 45 | G83 |
| [x] | G85 | **N5c** FE pipeline ứng tuyển + chuông thông báo | 30 | G84 |
| [x] | G102 | **N18 mockup** bảng Tuyển dụng, ngăn kéo thẻ, thẻ offer phía ứng viên (artifact để duyệt) | 30 | |
| [x] | G103 | **N18a** migration mở rộng `job_applications` + `application_stage_events`; `HIRED`, lý do loại, ghi stage event | 45 | G102 |
| [x] | G104 | **N18b** API bảng theo tin + thêm từ Kho ứng viên + ghi chú nội bộ + lịch sử | 45 | G103 |
| [x] | G105 | **N18c** đưa người đã Shortlist từ phiên lọc sang pipeline (kể cả phiên ẩn danh, có xác nhận) | 30 | G104 |
| [x] | G106 | **N18d** offer: bảng `offers`, gửi / rút / nhận / từ chối / hết hạn, thông báo 2 chiều | 45 | G103 |
| [x] | G107 | **N18e** FE trang Tuyển dụng + menu + bảng cột (mobile dạng Tabs) | 45 | G104 |
| [x] | G108 | **N18f** FE kéo-thả + "Chuyển sang…" + ngăn kéo chi tiết thẻ | 45 | G107, G106 |
| [x] | G109 | **N18g** FE nút "Đưa vào tuyển dụng" ở Lọc hồ sơ; danh sách ứng viên dùng "Mở pipeline" thay ô chọn trạng thái | 30 | G105, G107 |
| [x] | G110 | **N18h** FE ứng viên: thẻ offer Nhận/Từ chối, lịch sử ngắn, rút đơn = Đã loại; chuông cho recruiter | 45 | G106 |
| [x] | G111 | **F23** luật quanh bước Đã tuyển (chỉ sang Đã loại kèm lý do, loại nhầm đưa lại được, sửa nhãn ô bước) | 40 | G110 |
| [x] | G112 | **F24** bảng 5 cột + mục Đã tuyển thu gọn, chuyển sang Offer = gửi offer, nhãn "Chưa gửi offer" | 40 | G111 |
| [x] | G113 | **F25** thẻ từ Kho / phiên lọc gắn tài khoản ứng viên + thông báo mời + V15 + câu ở khu Offer | 45 | G112 |
| [x] | G114 | **F26** nhãn "CV nhà tuyển dụng tải lên" trên thẻ và ngăn kéo | 10 | G113 |
| [x] | G115 | **F27** chỉ báo ứng viên khi lần đầu vào Phỏng vấn / bị loại | 20 | G114 |
| [x] | G116 | **F28** mục Đã tuyển / Đã loại hiện 5 người mới nhất + Xem tất cả | 15 | G115 |
| [x] | G117 | **N20a** BE lịch phỏng vấn: V17, API đặt / sửa lịch, thông báo, DTO | 45 | |
| [x] | G118 | **N20b** FE lịch phỏng vấn: form trong ngăn kéo thẻ, ngày trên thẻ, phía ứng viên, chuông | 45 | G117 |
| [x] | G119 | **F12a** bỏ dùng `UserRepository` ngoài module auth (jd, screening, resume, audit) | 45 | |
| [x] | G120 | **F12b** bỏ dùng repository skill ngoài module skill (matching, screening) | 45 | |
| [x] | G121 | **F12c** bỏ dùng repository resume ngoài module resume (matching, jd, screening) | 45 | |
| [x] | G122 | **F12d** bỏ dùng repository jd ngoài module jd (matching, screening) | 45 | |
| [x] | G123 | **F12e** phần còn lại (task → screening, screening → matching, jd → screening) | 45 | |
| [x] | G124 | **N21a** BE lấy JD từ link (chặn SSRF, Tika) + test | 45 | |
| [x] | G125 | **N21b** FE ô link trong hộp thoại So khớp mới + sửa hướng dẫn bookmarklet | 30 | G124 |
| [x] | G126 | **N24a** API báo cáo tuyển dụng theo tin | 40 | |
| [x] | G127 | **N24b** FE màn báo cáo trên trang Tuyển dụng | 35 | G126 |
| [x] | G128 | **N25a** BE phiếu đánh giá phỏng vấn (V20, API) | 35 | |
| [x] | G129 | **N25b** FE phiếu đánh giá trong ngăn kéo thẻ + nhãn trên thẻ | 30 | G128 |
| [x] | G130 | **N26a** API gợi ý việc làm / ứng viên (engine, không AI) | 45 | |
| [x] | G131 | **N26b** FE thẻ gợi ý việc làm (trang Việc làm) + ứng viên gợi ý (trang Tuyển dụng) | 45 | G130 |
| [x] | G132 | **N27a** bộ nạp demo: tài khoản, 30 CV đã phân tích, 10 tin | 45 | |
| [x] | G133 | **N27b** demo: kết quả so khớp, thẻ pipeline, lịch phỏng vấn, offer, phiếu đánh giá | 45 | G132 |
| [x] | G134 | **N28** công khai CV + gợi ý / mời ứng viên công khai | 60 | G131 |
| [x] | G135 | **N29** tên công ty trên tin tuyển dụng | 30 | |
| [x] | G136 | **N36a** BE: V23 trường tin đầy đủ, tạo / sửa tin, kiểm tra dữ liệu, chặn nộp sau hạn | 45 | |
| [x] | G137 | **N36b** FE: form tạo / sửa tin đầy đủ (AI gợi ý điền địa điểm, hình thức từ JD) | 45 | G136 |
| [x] | G138 | **N36c** FE: hiển thị trên thẻ / chi tiết tin, gợi ý việc làm; bộ lọc địa điểm, hình thức, lương | 45 | G137 |
| [ ] | G139 | **A10** năm kinh nghiệm đúng ngành + formula v5 + chạy lại A1 từ cache | 60 | |
| [ ] | G140 | **N37a** BE gửi email (SMTP, nền, tắt được) cho offer / phỏng vấn / kết quả / mời | 45 | |
| [ ] | G141 | **N37b** FE tùy chọn nhận email trong Cài đặt + hướng dẫn cấu hình SMTP | 45 | G140 |
| [x] | G145 | **N40a** BE gửi email cho ứng viên của thẻ + lịch sử email (V28) | 40 | |
| [x] | G146 | **N40b** FE khung soạn email trong ngăn kéo thẻ (chọn mẫu, sửa người nhận) | 30 | G145 |
| [x] | G142 | **N38** mẫu tin nhắn cho ứng viên | 45 | |
| [x] | G143 | **N39** lưu việc làm | 30 | |
| [x] | G144 | **T1** test nhập CV công khai vào phiên lọc | 15 | |
| [x] | G86 | **N7a** quên mật khẩu (token + gửi email) | 45 | ➕ SMTP |
| [x] | G87 | **N7b** FE quên mật khẩu | 25 | G86 |
| [x] | G88 | **N7c** đăng nhập Google OAuth (backend) | 45 | ➕ Google client ID |
| [x] | G89 | **N7d** FE nút đăng nhập Google | 35 | G88 |
