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
}
