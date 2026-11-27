package com.screenly.screening.service;

import com.screenly.common.dto.PageResponse;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.screening.dto.request.CreateScreeningRequest;
import com.screenly.screening.dto.request.UpdateScreeningItemRequest;
import com.screenly.screening.dto.response.BatchUploadResponse;
import com.screenly.screening.dto.response.ScreeningCompareResponse;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import com.screenly.screening.dto.response.ScreeningResponse;
import com.screenly.screening.dto.response.ScreeningStatsResponse;
import com.screenly.screening.enums.ScreeningDecision;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ScreeningService {

    /**
     * Tạo một chiến dịch sàng lọc hồ sơ mới kèm theo Job Description.
     */
    ScreeningResponse createScreening(CreateScreeningRequest request);

    /**
     * Lấy thông tin chi tiết của một phiên screening.
     */
    ScreeningResponse getScreeningById(Long id);

    /** N15: thống kê cho cả phiên (điểm TB/cao/thấp, khoảng điểm, thành phần, quyết định). */
    ScreeningStatsResponse getScreeningStats(Long id);

    /**
     * Lấy danh sách toàn bộ các phiên screening của nhà tuyển dụng đang đăng nhập.
     */
    List<ScreeningResponse> getMyScreenings();

    /**
     * Lấy danh sách các phiên screening của nhà tuyển dụng có phân trang.
     */
    PageResponse<ScreeningResponse> getMyScreenings(int page, int size);

    /**
     * Tiếp nhận upload hàng loạt CV (20-50 files) vào phiên screening và kích hoạt tác vụ nền.
     */
    BatchUploadResponse uploadBatchResumes(Long screeningId, List<MultipartFile> files);

    /**
     * Nhập danh sách ứng viên có sẵn từ Kho ứng viên (Talent Pool) vào phiên sàng lọc
     * và kích hoạt tính điểm so khớp tự động với JD mà không cần upload lại file PDF.
     */
    BatchUploadResponse importResumesFromTalentPool(Long screeningId, List<Long> resumeIds);

    /**
     * Lấy danh sách kết quả sàng lọc ứng viên của một phiên screening (phân trang, lọc theo điểm, decision, sắp xếp theo điểm).
     */
    PageResponse<ScreeningItemResponse> getScreeningResults(
            Long screeningId,
            int page,
            int size,
            String sort,
            String direction,
            ScreeningDecision decision,
            Integer minScore,
            Integer maxScore
    );

    /**
     * Cập nhật quyết định (Shortlist / Reject) và ghi chú của nhà tuyển dụng cho một ứng viên.
     */
    ScreeningItemResponse updateItemDecision(Long screeningId, Long itemId, UpdateScreeningItemRequest request);

    /**
     * N4a: so sánh 2–3 ứng viên (theo id screening item) trong cùng phiên, kèm bảng skill của JD theo từng người.
     * Chỉ đọc kết quả đã lưu; phiên ẩn danh thì che thông tin như bảng xếp hạng.
     */
    ScreeningCompareResponse compareItems(Long screeningId, List<Long> itemIds);

    /**
     * N18c: đưa người đã Shortlist sang pipeline của tin tuyển dụng của phiên (bước Vào vòng trong).
     * Người chưa Shortlist trả NOT_SHORTLISTED. Phiên ẩn danh: danh tính hiện trong pipeline, ghi audit.
     */
    List<AddToPipelineResult> moveToPipeline(Long screeningId, List<Long> itemIds);

    /** N30B: Shortlist `count` người điểm cao nhất (đã chấm, chưa bị loại) và đưa vào bảng Tuyển dụng của tin. */
    List<AddToPipelineResult> moveTopToPipeline(Long screeningId, int count);

    /**
     * Xuất báo cáo kết quả sàng lọc ứng viên ra file CSV chuẩn OpenCSV hỗ trợ Unicode/UTF-8 tiếng Việt.
     */
    byte[] exportScreeningCsv(Long screeningId);

    /**
     * Xóa một phiên screening và các liên kết liên quan.
     */
    void deleteScreening(Long id);

    /**
     * Bật/tắt sàng lọc ẩn danh (N11a): khi bật, kết quả và file CSV che thông tin nhận dạng ứng viên.
     * Mỗi lần đổi trạng thái được ghi audit log.
     */
    ScreeningResponse updateBlindMode(Long id, boolean enabled);

    /** F12e: chạy lại lô của phiên lọc (task thử lại SCREENING_BATCH); không tìm thấy phiên thì chỉ ghi log. */
    void retryBatch(Long screeningId, Long taskId);
}
