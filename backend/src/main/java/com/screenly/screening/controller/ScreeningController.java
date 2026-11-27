package com.screenly.screening.controller;

import com.screenly.screening.dto.response.ScreeningStatsResponse;
import com.screenly.common.dto.ApiResponse;
import com.screenly.common.ratelimit.RateLimit;
import com.screenly.common.dto.PageResponse;
import com.screenly.screening.dto.request.CreateScreeningRequest;
import com.screenly.screening.dto.request.ImportTalentRequest;
import com.screenly.screening.dto.request.MoveToPipelineRequest;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.screening.dto.request.UpdateBlindModeRequest;
import com.screenly.screening.dto.request.UpdateScreeningItemRequest;
import com.screenly.screening.dto.response.BatchUploadResponse;
import com.screenly.screening.dto.response.ScreeningCompareResponse;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import com.screenly.screening.dto.response.ScreeningResponse;
import com.screenly.screening.enums.ScreeningDecision;
import com.screenly.screening.service.ScreeningService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/screenings")
@RequiredArgsConstructor
@Tag(name = "Recruiter Screening", description = "Campaign management, batch resume screening, candidate ranking, and CSV export")
public class ScreeningController {

    private final ScreeningService screeningService;

    @PostMapping
    @Operation(summary = "Tạo một chiến dịch tuyển dụng / phiên lọc hồ sơ mới kèm Job Description")
    public ResponseEntity<ApiResponse<ScreeningResponse>> createScreening(
            @Valid @RequestBody CreateScreeningRequest request) {
        log.info("REST request to create screening campaign: name='{}'", request.getName());
        ScreeningResponse response = screeningService.createScreening(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Created screening campaign successfully", response));
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách các phiên lọc hồ sơ của nhà tuyển dụng hiện tại (phân trang)")
    public ResponseEntity<ApiResponse<PageResponse<ScreeningResponse>>> getMyScreenings(
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {
        log.info("REST request to get screenings: page={}, size={}", page, size);
        PageResponse<ScreeningResponse> response = screeningService.getMyScreenings(page, size);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}/stats")
    @Operation(summary = "Thống kê cho cả phiên lọc hồ sơ (N15)")
    public ResponseEntity<ApiResponse<ScreeningStatsResponse>> getScreeningStats(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.success(screeningService.getScreeningStats(id)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Lấy chi tiết một phiên lọc hồ sơ")
    public ResponseEntity<ApiResponse<ScreeningResponse>> getScreeningById(
            @PathVariable("id") Long id) {
        log.info("REST request to get screening id={}", id);
        ScreeningResponse response = screeningService.getScreeningById(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @RateLimit(limit = 5, durationInSeconds = 60, key = "screening.batch_upload")
    @PostMapping(value = "/{id}/resumes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Tiếp nhận upload hàng loạt CV (20-50 files) và kích hoạt phân tích nền")
    public ResponseEntity<ApiResponse<BatchUploadResponse>> uploadBatchResumes(
            @PathVariable("id") Long id,
            @RequestParam("files") List<MultipartFile> files) {
        log.info("REST request to batch upload {} resumes into screening id={}", files != null ? files.size() : 0, id);
        BatchUploadResponse response = screeningService.uploadBatchResumes(id, files);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Batch upload accepted and queued for processing", response));
    }

    @PostMapping("/{id}/import-resumes")
    @Operation(summary = "Nhập danh sách ứng viên từ Kho ứng viên vào phiên sàng lọc để tính điểm so khớp")
    public ResponseEntity<ApiResponse<BatchUploadResponse>> importResumes(
            @PathVariable("id") Long id,
            @Valid @RequestBody ImportTalentRequest request) {
        log.info("REST request to import {} resumes into screening id={}",
                request.getResumeIds() != null ? request.getResumeIds().size() : 0, id);
        BatchUploadResponse response = screeningService.importResumesFromTalentPool(id, request.getResumeIds());
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Resumes imported and queued for matching", response));
    }

    @GetMapping("/{id}/results")
    @Operation(summary = "Lấy danh sách kết quả sàng lọc ứng viên (phân trang, lọc điểm, lọc decision, sắp xếp)")
    public ResponseEntity<ApiResponse<PageResponse<ScreeningItemResponse>>> getScreeningResults(
            @PathVariable("id") Long id,
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", defaultValue = "score") String sort,
            @RequestParam(value = "direction", defaultValue = "desc") String direction,
            @RequestParam(value = "decision", required = false) ScreeningDecision decision,
            @RequestParam(value = "minScore", required = false) Integer minScore,
            @RequestParam(value = "maxScore", required = false) Integer maxScore) {
        log.info("REST request to get screening results: screeningId={}, page={}, size={}, sort={}, dir={}, decision={}, minScore={}, maxScore={}",
                id, page, size, sort, direction, decision, minScore, maxScore);

        PageResponse<ScreeningItemResponse> response = screeningService.getScreeningResults(
                id, page, size, sort, direction, decision, minScore, maxScore
        );
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}/compare")
    @Operation(summary = "So sánh 2–3 ứng viên trong phiên: điểm, thành phần điểm và từng skill của JD (N4)")
    public ResponseEntity<ApiResponse<ScreeningCompareResponse>> compareItems(
            @PathVariable("id") Long id,
            @RequestParam("itemIds") List<Long> itemIds) {
        log.info("REST request to compare screening items: screeningId={}, itemIds={}", id, itemIds);
        return ResponseEntity.ok(ApiResponse.success(screeningService.compareItems(id, itemIds)));
    }

    @PostMapping("/{id}/items/to-pipeline")
    @Operation(summary = "Đưa ứng viên đã Shortlist sang pipeline của tin tuyển dụng của phiên (N18)")
    public ResponseEntity<ApiResponse<List<AddToPipelineResult>>> moveToPipeline(
            @PathVariable("id") Long id,
            @Valid @RequestBody MoveToPipelineRequest request) {
        log.info("REST request to move screening items to pipeline: screeningId={}, count={}", id, request.getItemIds().size());
        return ResponseEntity.ok(ApiResponse.success(screeningService.moveToPipeline(id, request.getItemIds())));
    }

    @PostMapping("/{id}/top-to-pipeline")
    @Operation(summary = "N30B: Shortlist N người điểm cao nhất và đưa vào bảng Tuyển dụng của tin")
    public ResponseEntity<ApiResponse<List<AddToPipelineResult>>> moveTopToPipeline(
            @PathVariable("id") Long id, @RequestParam("count") int count) {
        return ResponseEntity.ok(ApiResponse.success(screeningService.moveTopToPipeline(id, count)));
    }

    @PatchMapping("/{id}/items/{itemId}")
    @Operation(summary = "Cập nhật quyết định (Shortlist / Reject) và ghi chú của nhà tuyển dụng cho ứng viên")
    public ResponseEntity<ApiResponse<ScreeningItemResponse>> updateItemDecision(
            @PathVariable("id") Long id,
            @PathVariable("itemId") Long itemId,
            @Valid @RequestBody UpdateScreeningItemRequest request) {
        log.info("REST request to update decision for item itemId={} in screening id={}", itemId, id);
        ScreeningItemResponse response = screeningService.updateItemDecision(id, itemId, request);
        return ResponseEntity.ok(ApiResponse.success("Updated candidate decision successfully", response));
    }

    @PatchMapping("/{id}/blind-mode")
    @Operation(summary = "Bật/tắt sàng lọc ẩn danh: che tên, email, tên file, tên trường và text CV trong kết quả (N11)")
    public ResponseEntity<ApiResponse<ScreeningResponse>> updateBlindMode(
            @PathVariable("id") Long id,
            @Valid @RequestBody UpdateBlindModeRequest request) {
        log.info("REST request to set blind mode={} for screening id={}", request.getEnabled(), id);
        ScreeningResponse response = screeningService.updateBlindMode(id, request.getEnabled());
        return ResponseEntity.ok(ApiResponse.success("Updated blind mode successfully", response));
    }

    @GetMapping(value = "/{id}/export.csv", produces = "text/csv; charset=UTF-8")
    @Operation(summary = "Xuất báo cáo kết quả sàng lọc ứng viên ra file CSV chuẩn UTF-8 tiếng Việt")
    public ResponseEntity<byte[]> exportScreeningCsv(@PathVariable("id") Long id) {
        log.info("REST request to export CSV for screening id={}", id);
        byte[] csvData = screeningService.exportScreeningCsv(id);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"screening-" + id + "-results.csv\"")
                .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=UTF-8")
                .body(csvData);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa một phiên lọc hồ sơ")
    public ResponseEntity<ApiResponse<Void>> deleteScreening(@PathVariable("id") Long id) {
        log.info("REST request to delete screening id={}", id);
        screeningService.deleteScreening(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted screening session successfully", null));
    }
}
