package com.screenly.jd.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.common.ratelimit.RateLimit;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;
import com.screenly.jd.service.JobDescriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/jds")
@RequiredArgsConstructor
@Tag(name = "Job Description", description = "Job Description creation, parsing and samples APIs")
public class JobDescriptionController {

    private final JobDescriptionService jdService;

    @RateLimit(limit = 10, durationInSeconds = 60, key = "jd.create")
    @PostMapping
    @Operation(summary = "Create and parse a Job Description from raw text or sampleId using LLM")
    public ResponseEntity<ApiResponse<JdResponse>> createJobDescription(@RequestBody JdCreateRequest request) {
        JdResponse response = jdService.createJobDescription(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Job description created and analyzed successfully", response));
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

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update JD hiring status (OPEN / CLOSED)")
    public ResponseEntity<ApiResponse<JdResponse>> updateJdStatus(
            @PathVariable("id") Long id,
            @RequestBody @jakarta.validation.Valid com.screenly.jd.dto.request.JdStatusUpdateRequest request) {
        JdResponse response = jdService.updateJdStatus(id, request.getStatus());
        return ResponseEntity.ok(ApiResponse.success("Trạng thái tuyển dụng đã được cập nhật thành công", response));
    }

    @PostMapping("/{id}/apply")
    @Operation(summary = "Apply to a job description with candidate resume")
    public ResponseEntity<ApiResponse<com.screenly.jd.dto.response.JobApplicationResponse>> applyToJob(
            @PathVariable("id") Long id,
            @RequestBody @jakarta.validation.Valid com.screenly.jd.dto.request.JdApplyRequest request) {
        com.screenly.jd.dto.response.JobApplicationResponse response = jdService.applyToJob(id, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Hồ sơ ứng tuyển đã được gửi thành công!", response));
    }

    @GetMapping("/{id}/applications")
    @Operation(summary = "Get list of candidate applications for a specific JD (Recruiter/Admin)")
    public ResponseEntity<ApiResponse<List<com.screenly.jd.dto.response.JobApplicationResponse>>> getJdApplications(
            @PathVariable("id") Long id) {
        List<com.screenly.jd.dto.response.JobApplicationResponse> response = jdService.getJdApplications(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/my-applications")
    @Operation(summary = "Get list of jobs applied by current candidate")
    public ResponseEntity<ApiResponse<List<com.screenly.jd.dto.response.JobApplicationResponse>>> getMyApplications() {
        List<com.screenly.jd.dto.response.JobApplicationResponse> response = jdService.getMyApplications();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/applications/{applicationId}")
    @Operation(summary = "Delete / remove candidate application (Recruiter JD owner, Candidate or Admin)")
    public ResponseEntity<ApiResponse<Void>> deleteJobApplication(
            @PathVariable("applicationId") Long applicationId) {
        jdService.deleteJobApplication(applicationId);
        return ResponseEntity.ok(ApiResponse.success("Hồ sơ ứng tuyển đã được xóa thành công", null));
    }
}
