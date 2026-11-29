package com.screenly.jd.controller;

import java.util.stream.Collectors;
import java.util.Map;
import com.screenly.jd.dto.JdWeights;
import com.screenly.matching.service.FitReportService;
import com.screenly.matching.dto.response.FitSummary;
import com.screenly.common.dto.ApiResponse;
import com.screenly.common.ratelimit.RateLimit;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;
import com.screenly.jd.dto.response.JdSubmitResponse;
import com.screenly.jd.service.JdSubmissionService;
import com.screenly.jd.service.ApplicationPipelineService;
import com.screenly.jd.service.JdUrlImportService;
import com.screenly.jd.service.OfferService;
import com.screenly.jd.dto.request.SendOfferRequest;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.jd.service.CvLinkService;
import com.screenly.jd.service.CandidateEmailService;
import com.screenly.jd.dto.request.CandidateEmailRequest;
import com.screenly.jd.dto.response.CandidateEmailResponse;
import com.screenly.jd.dto.response.CvLinkRequestResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.request.JdStatusUpdateRequest;
import com.screenly.jd.dto.request.JobApplicationStatusUpdateRequest;
import com.screenly.jd.dto.request.AddToPipelineRequest;
import com.screenly.jd.dto.request.InterviewFeedbackRequest;
import com.screenly.jd.dto.request.JdUrlRequest;
import com.screenly.jd.dto.request.JdUpdateRequest;
import com.screenly.jd.dto.request.RecruiterNoteRequest;
import com.screenly.jd.dto.request.ScheduleInterviewRequest;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.dto.response.PipelineBoardResponse;
import com.screenly.jd.dto.response.StageEventResponse;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.dto.response.ImportedJdResponse;
import com.screenly.jd.dto.response.JobClosePreview;
import com.screenly.jd.dto.response.RecruitmentReportResponse;
import com.screenly.jd.dto.response.JobApplicationResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/jds")
@RequiredArgsConstructor
@Tag(name = "Job Description", description = "Job Description creation, parsing and samples APIs")
public class JobDescriptionController {

    private final JobDescriptionService jdService;
    private final FitReportService fitReportService;
    private final JdSubmissionService jdSubmissionService;
    private final ApplicationPipelineService pipelineService;
    private final OfferService offerService;
    private final JdUrlImportService jdUrlImportService;
    private final CvLinkService cvLinkService;
    private final CandidateEmailService candidateEmailService;

    @RateLimit(limit = 10, durationInSeconds = 60, key = "jd.create")
    @PostMapping
    @Operation(summary = "Create and parse a Job Description from raw text or sampleId using LLM")
    public ResponseEntity<ApiResponse<JdResponse>> createJobDescription(@RequestBody @Valid JdCreateRequest request) {
        JdResponse response = jdService.createJobDescription(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Job description created and analyzed successfully", response));
    }

    /**
     * P3a: dùng chung hạn mức với POST /jds (cùng key jd.create). Trả 202 ngay; JD được phân tích ở nền.
     */
    @RateLimit(limit = 10, durationInSeconds = 60, key = "jd.create")
    @PostMapping("/submit")
    @Operation(summary = "Submit JD text for background analysis; poll /api/tasks/{taskId}, its refId is the JD id when DONE")
    public ResponseEntity<ApiResponse<JdSubmitResponse>> submitJobDescription(@RequestBody @Valid JdCreateRequest request) {
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Job description accepted for analysis", jdSubmissionService.submit(request)));
    }

    @GetMapping("/samples")
    @Operation(summary = "Get list of available sample Job Descriptions (Public)")
    public ResponseEntity<ApiResponse<List<JdSampleResponse>>> getSampleJds() {
        List<JdSampleResponse> samples = jdService.getSampleJds();
        return ResponseEntity.ok(ApiResponse.success(samples));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get detailed information and extracted data of a specific Job Description")
    public ResponseEntity<ApiResponse<JdResponse>> getJobDescription(@PathVariable("id") Long id) {
        JdResponse response = jdService.getJobDescription(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/me")
    @Operation(summary = "Get all Job Descriptions created by currently authenticated user")
    public ResponseEntity<ApiResponse<List<JdResponse>>> getMyJobDescriptions() {
        List<JdResponse> response = jdService.getMyJobDescriptions();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @RateLimit(limit = 30, durationInSeconds = 3600, key = "pipeline.email")
    @PostMapping("/applications/{applicationId}/emails")
    @Operation(summary = "N40: chủ tin gửi email cho ứng viên của thẻ (Reply-To = email người gửi); lưu người nhận + tiêu đề")
    public ResponseEntity<ApiResponse<CandidateEmailResponse>> sendCandidateEmail(
            @PathVariable("applicationId") Long applicationId, @RequestBody @Valid CandidateEmailRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã gửi email.", candidateEmailService.send(applicationId, request)));
    }

    @GetMapping("/applications/{applicationId}/emails")
    @Operation(summary = "N40: email đã gửi cho ứng viên của thẻ (chủ tin / ADMIN)")
    public ResponseEntity<ApiResponse<List<CandidateEmailResponse>>> getCandidateEmails(@PathVariable("applicationId") Long applicationId) {
        return ResponseEntity.ok(ApiResponse.success(candidateEmailService.history(applicationId)));
    }

    @GetMapping("/link-requests")
    @Operation(summary = "N19: yêu cầu xác nhận 'CV nhà tuyển dụng tải lên có phải của bạn?' đang chờ trả lời")
    public ResponseEntity<ApiResponse<List<CvLinkRequestResponse>>> getLinkRequests() {
        return ResponseEntity.ok(ApiResponse.success(cvLinkService.myPending()));
    }

    @PostMapping("/link-requests/{id}/respond")
    @Operation(summary = "N19: ứng viên trả lời; accept=true thì thẻ gắn vào tài khoản của họ")
    public ResponseEntity<ApiResponse<Void>> respondLinkRequest(@PathVariable("id") Long id, @RequestParam("accept") boolean accept) {
        cvLinkService.respond(id, accept);
        return ResponseEntity.ok(ApiResponse.success("OK", null));
    }

    @GetMapping("/saved")
    @Operation(summary = "N39: tin đã lưu của người dùng (mới lưu trước, gồm cả tin đã đóng / hết hạn)")
    public ResponseEntity<ApiResponse<List<JdResponse>>> getSavedJobs() {
        return ResponseEntity.ok(ApiResponse.success(jdService.getSavedJobs()));
    }

    @PutMapping("/{id}/saved")
    @Operation(summary = "N39: lưu tin tuyển dụng")
    public ResponseEntity<ApiResponse<Void>> saveJob(@PathVariable("id") Long id) {
        jdService.saveJob(id);
        return ResponseEntity.ok(ApiResponse.success("OK", null));
    }

    @DeleteMapping("/{id}/saved")
    @Operation(summary = "N39: bỏ lưu tin tuyển dụng")
    public ResponseEntity<ApiResponse<Void>> unsaveJob(@PathVariable("id") Long id) {
        jdService.unsaveJob(id);
        return ResponseEntity.ok(ApiResponse.success("OK", null));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a Job Description created by currently authenticated user")
    public ResponseEntity<ApiResponse<Void>> deleteJobDescription(@PathVariable("id") Long id) {
        jdService.deleteJobDescription(id);
        return ResponseEntity.ok(ApiResponse.success("Job description deleted successfully", null));
    }

    @GetMapping("/explore")
    @Operation(summary = "Explore active job descriptions (accessible to candidates and recruiters)")
    public ResponseEntity<ApiResponse<List<JdResponse>>> getExploreJobs(
            @RequestParam(value = "keyword", required = false) String keyword) {
        List<JdResponse> response = jdService.getExploreJobs(keyword);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @RateLimit(limit = 10, durationInSeconds = 60, key = "jd.fetch-url")
    @PostMapping("/fetch-url")
    @Operation(summary = "N21: lấy chữ của một trang tin tuyển dụng từ link (không lưu; trang chặn / cần đăng nhập thì báo tự copy)")
    public ResponseEntity<ApiResponse<ImportedJdResponse>> fetchJdFromUrl(@RequestBody @Valid JdUrlRequest request) {
        return ResponseEntity.ok(ApiResponse.success(jdUrlImportService.fetch(request.url())));
    }

    @PutMapping("/{id}")
    @Operation(summary = "N36: sửa tiêu đề + thông tin tin (công ty, địa điểm, hình thức, lương, hạn nộp…); nội dung JD giữ nguyên")
    public ResponseEntity<ApiResponse<JdResponse>> updateJobDescription(
            @PathVariable("id") Long id, @RequestBody @Valid JdUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(jdService.updateJobDescription(id, request)));
    }

    @PutMapping("/{id}/headcount")
    @Operation(summary = "N34: số người cần tuyển (bỏ trống = không đặt)")
    public ResponseEntity<ApiResponse<JdResponse>> updateHeadcount(
            @PathVariable("id") Long id, @RequestParam(name = "count", required = false) Integer count) {
        return ResponseEntity.ok(ApiResponse.success(jdService.updateHeadcount(id, count)));
    }

    @GetMapping("/{id}/close-preview")
    @Operation(summary = "N32: tóm tắt người còn trong quy trình trước khi đóng tin")
    public ResponseEntity<ApiResponse<JobClosePreview>> getClosePreview(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.success(jdService.getClosePreview(id)));
    }

    @PostMapping("/{id}/close")
    @Operation(summary = "N32: đóng tin; rejectRemaining=true loại người còn lại (báo ứng viên, rút offer đang chờ)")
    public ResponseEntity<ApiResponse<JdResponse>> closeJob(
            @PathVariable("id") Long id, @RequestParam(name = "rejectRemaining", defaultValue = "true") boolean rejectRemaining) {
        return ResponseEntity.ok(ApiResponse.success(jdService.closeJob(id, rejectRemaining)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update JD hiring status (OPEN / CLOSED)")
    public ResponseEntity<ApiResponse<JdResponse>> updateJdStatus(
            @PathVariable("id") Long id,
            @RequestBody @Valid JdStatusUpdateRequest request) {
        JdResponse response = jdService.updateJdStatus(id, request.getStatus());
        return ResponseEntity.ok(ApiResponse.success("Trạng thái tuyển dụng đã được cập nhật thành công", response));
    }

    @PutMapping("/{id}/weights")
    @Operation(summary = "N3: set this JD's scoring weights in percent (sum 100); empty body resets to the defaults")
    public ResponseEntity<ApiResponse<JdResponse>> updateJdWeights(
            @PathVariable("id") Long id,
            @RequestBody(required = false) @Valid JdWeights weights) {
        return ResponseEntity.ok(ApiResponse.success(jdService.updateJdWeights(id, weights)));
    }

    @PostMapping("/{id}/apply")
    @Operation(summary = "Apply to a job description with candidate resume")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> applyToJob(
            @PathVariable("id") Long id,
            @RequestBody @Valid JdApplyRequest request) {
        JobApplicationResponse response = jdService.applyToJob(id, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Hồ sơ ứng tuyển đã được gửi thành công!", response));
    }

    @GetMapping("/{id}/applications")
    @Operation(summary = "Get list of candidate applications for a specific JD (Recruiter/Admin)")
    public ResponseEntity<ApiResponse<List<JobApplicationResponse>>> getJdApplications(
            @PathVariable("id") Long id) {
        // jdService đã kiểm tra quyền xem danh sách; Fit Report (N8) ghép ở đây để tránh vòng phụ thuộc jd <-> matching
        List<JobApplicationResponse> response = withFit(id, jdService.getJdApplications(id));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/my-applications")
    @Operation(summary = "Get list of jobs applied by current candidate")
    public ResponseEntity<ApiResponse<List<JobApplicationResponse>>> getMyApplications() {
        List<JobApplicationResponse> response = jdService.getMyApplications();
        response.stream()
                .collect(Collectors.groupingBy(JobApplicationResponse::getJdId))
                .forEach((jdId, apps) -> withFit(jdId, apps));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/applications/{applicationId}")
    @Operation(summary = "Delete / remove candidate application (Recruiter JD owner, Candidate or Admin)")
    public ResponseEntity<ApiResponse<Void>> deleteJobApplication(
            @PathVariable("applicationId") Long applicationId) {
        jdService.deleteJobApplication(applicationId);
        return ResponseEntity.ok(ApiResponse.success("Hồ sơ ứng tuyển đã được xóa thành công", null));
    }

    @PatchMapping("/applications/{applicationId}/status")
    @Operation(summary = "Đổi trạng thái hồ sơ ứng tuyển trong pipeline (Recruiter sở hữu JD / Admin), báo cho ứng viên (N5)")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> updateApplicationStatus(
            @PathVariable("applicationId") Long applicationId,
            @RequestBody @Valid JobApplicationStatusUpdateRequest request) {
        JobApplicationResponse response = pipelineService.moveStage(applicationId, request.getStatus(), request.getRejectionReason(), request.getMessage());
        withFit(response.getJdId(), List.of(response));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}/report")
    @Operation(summary = "N24: báo cáo tuyển dụng của tin (phễu, thời gian mỗi bước, nguồn, lý do loại, offer)")
    public ResponseEntity<ApiResponse<RecruitmentReportResponse>> getReport(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.getReport(id)));
    }

    @GetMapping("/{id}/pipeline")
    @Operation(summary = "Bảng pipeline của tin tuyển dụng: mỗi bước một cột, kèm Fit Report (N18)")
    public ResponseEntity<ApiResponse<PipelineBoardResponse>> getPipeline(@PathVariable("id") Long id) {
        PipelineBoardResponse board = pipelineService.getBoard(id);
        withFit(id, board.getColumns().stream().flatMap(c -> c.getCards().stream()).toList());
        return ResponseEntity.ok(ApiResponse.success(board));
    }

    @PostMapping("/{id}/pipeline")
    @Operation(summary = "Thêm CV từ Kho ứng viên vào pipeline (bước Đang xem xét); chỉ CV mình được xem (N18)")
    public ResponseEntity<ApiResponse<List<AddToPipelineResult>>> addToPipeline(
            @PathVariable("id") Long id,
            @RequestBody @Valid AddToPipelineRequest request) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.addResumes(
                id, request.getResumeIds(), ApplicationSource.TALENT_POOL, JobApplicationStatus.REVIEWING)));
    }

    @PatchMapping("/applications/{applicationId}/recruiter-note")
    @Operation(summary = "Ghi chú nội bộ của bên tuyển dụng trên một thẻ (N18)")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> updateRecruiterNote(
            @PathVariable("applicationId") Long applicationId,
            @RequestBody @Valid RecruiterNoteRequest request) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.updateRecruiterNote(applicationId, request.getNote())));
    }

    @PutMapping("/applications/{applicationId}/interview")
    @Operation(summary = "N20: đặt / sửa lịch phỏng vấn (chủ tin); thẻ chưa ở Phỏng vấn thì tự chuyển sang, ứng viên nhận thông báo")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> scheduleInterview(
            @PathVariable("applicationId") Long applicationId,
            @RequestBody @Valid ScheduleInterviewRequest request) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.scheduleInterview(applicationId, request)));
    }

    @PutMapping("/applications/{applicationId}/interview-feedback")
    @Operation(summary = "N25: lưu / sửa phiếu đánh giá phỏng vấn (chủ tin; ứng viên không thấy)")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> saveInterviewFeedback(
            @PathVariable("applicationId") Long applicationId,
            @RequestBody @Valid InterviewFeedbackRequest request) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.saveInterviewFeedback(applicationId, request)));
    }

    @GetMapping("/applications/{applicationId}/history")
    @Operation(summary = "Lịch sử bước của hồ sơ (chủ tin thấy người chuyển + lý do; ứng viên thì không) (N18)")
    public ResponseEntity<ApiResponse<List<StageEventResponse>>> getApplicationHistory(
            @PathVariable("applicationId") Long applicationId) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.getHistory(applicationId)));
    }

    @PostMapping("/applications/{applicationId}/offers")
    @Operation(summary = "Gửi offer cho hồ sơ ở bước Phỏng vấn / Offer; ứng viên nhận thông báo và tự trả lời (N18)")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> sendOffer(
            @PathVariable("applicationId") Long applicationId,
            @RequestBody @Valid SendOfferRequest request) {
        JobApplicationResponse response = offerService.send(applicationId, request);
        withFit(response.getJdId(), List.of(response));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/applications/{applicationId}/withdraw")
    @Operation(summary = "Ứng viên rút đơn: chuyển sang Đã loại (lý do rút đơn), recruiter vẫn thấy lịch sử (N18)")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> withdrawApplication(
            @PathVariable("applicationId") Long applicationId) {
        return ResponseEntity.ok(ApiResponse.success(pipelineService.withdraw(applicationId)));
    }

    /** Gắn tóm tắt Fit Report (N8) vào từng hồ sơ ứng tuyển của cùng một JD. */
    private List<JobApplicationResponse> withFit(Long jdId, List<JobApplicationResponse> applications) {
        Map<Long, FitSummary> fits = fitReportService.latestByResume(jdId,
                applications.stream().map(JobApplicationResponse::getResumeId).toList());
        applications.forEach(app -> app.setFit(fits.get(app.getResumeId())));
        return applications;
    }
}
