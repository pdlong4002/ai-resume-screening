package com.screenly.resume.controller;

import com.screenly.common.dto.ApiResponse;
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
            @RequestParam("file") MultipartFile file) {
        ResumeUploadResponse response = resumeService.uploadResume(file);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Resume uploaded successfully and scheduled for background parsing", response));
    }

    @GetMapping("/me")
    @Operation(summary = "Get all resumes belonging to the currently authenticated user")
    public ResponseEntity<ApiResponse<List<ResumeResponse>>> getMyResumes() {
        List<ResumeResponse> response = resumeService.getMyResumes();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get detailed information and extracted data of a specific resume")
    public ResponseEntity<ApiResponse<ResumeResponse>> getResumeById(@PathVariable("id") Long id) {
        ResumeResponse response = resumeService.getResumeById(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a resume and associated physical file and vector records")
    public ResponseEntity<ApiResponse<Void>> deleteResume(@PathVariable("id") Long id) {
        resumeService.deleteResume(id);
        return ResponseEntity.ok(ApiResponse.success("Resume deleted successfully", null));
    }
}
