package com.screenly.resume.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.common.dto.PageResponse;
import com.screenly.resume.dto.response.ResumeResponse;
import com.screenly.resume.dto.response.ResumeUploadResponse;
import com.screenly.resume.service.ResumeService;
import com.screenly.common.ratelimit.RateLimit;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/resumes")
@RequiredArgsConstructor
@Tag(name = "Resume", description = "Resume upload, management and parsing APIs")
public class ResumeController {

    private final ResumeService resumeService;

    @RateLimit(limit = 10, durationInSeconds = 60, key = "resume.upload")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload a candidate resume (PDF/DOCX, <= 5MB). Returns 202 Accepted + taskId")
    public ResponseEntity<ApiResponse<ResumeUploadResponse>> uploadResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "previousResumeId", required = false) Long previousResumeId) {
        ResumeUploadResponse response = resumeService.uploadResume(file, previousResumeId);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Resume uploaded successfully and scheduled for background parsing", response));
    }

    @GetMapping("/me")
    @Operation(summary = "Get all resumes belonging to the currently authenticated user")
    public ResponseEntity<ApiResponse<List<ResumeResponse>>> getMyResumes() {
        List<ResumeResponse> response = resumeService.getMyResumes();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/talent-pool")
    @Operation(summary = "Search recruiter's candidate talent pool with optional AI semantic query, skill and minYears filters")
    public ResponseEntity<ApiResponse<PageResponse<ResumeResponse>>> getTalentPool(
            @RequestParam(value = "query", required = false) String query,
            @RequestParam(value = "skill", required = false) String skill,
            @RequestParam(value = "minYears", required = false) Integer minYears,
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        PageResponse<ResumeResponse> response = resumeService.searchTalentPool(query, skill, minYears, page, size);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get detailed information and extracted data of a specific resume")
    public ResponseEntity<ApiResponse<ResumeResponse>> getResumeById(@PathVariable("id") Long id) {
        ResumeResponse response = resumeService.getResumeById(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}/file")
    @Operation(summary = "Download or stream the original uploaded resume file (PDF/DOCX)")
    public ResponseEntity<org.springframework.core.io.Resource> getResumeFile(@PathVariable("id") Long id) {
        ResumeResponse resume = resumeService.getResumeById(id);
        org.springframework.core.io.Resource resource = resumeService.getResumeResource(id);

        String contentType = resume.getContentType() != null ? resume.getContentType() : "application/pdf";
        return ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.parseMediaType(contentType))
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resume.getOriginalFilename() + "\"")
                .body(resource);
    }

    @PatchMapping("/{id}/open-to-recruiters")
    @Operation(summary = "N28: bật / tắt công khai CV cho nhà tuyển dụng (chủ CV)")
    public ResponseEntity<ApiResponse<ResumeResponse>> updateOpenToRecruiters(
            @PathVariable("id") Long id, @RequestParam("open") boolean open) {
        return ResponseEntity.ok(ApiResponse.success(resumeService.updateOpenToRecruiters(id, open)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a resume and associated physical file and vector records")
    public ResponseEntity<ApiResponse<Void>> deleteResume(@PathVariable("id") Long id) {
        resumeService.deleteResume(id);
        return ResponseEntity.ok(ApiResponse.success("Resume deleted successfully", null));
    }
}
