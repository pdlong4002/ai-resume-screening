package com.screenly.matching.controller;

import com.screenly.ai.service.VectorStoreService;
import com.screenly.common.dto.ApiResponse;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.dto.request.SemanticSearchRequest;
import com.screenly.matching.dto.response.SemanticSearchResultDto;
import com.screenly.matching.dto.response.SemanticSimilarityResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.repository.ResumeRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
@Tag(name = "Matching & Semantic Search", description = "Semantic vector search and CV-JD similarity APIs")
public class MatchingController {

    private final VectorStoreService vectorStoreService;
    private final JobDescriptionRepository jdRepository;
    private final ResumeRepository resumeRepository;

    @PostMapping("/semantic-search")
    @Operation(summary = "Search similar resumes using Spring AI VectorStore semantic similarity")
    public ResponseEntity<ApiResponse<List<SemanticSearchResultDto>>> searchSimilarResumes(
            @Valid @RequestBody SemanticSearchRequest request) {
        log.info("Executing semantic search for query: '{}', topK={}, threshold={}",
                request.getQuery(), request.getTopK(), request.getThreshold());

        List<SemanticSearchResultDto> results = vectorStoreService.searchSimilar(
                request.getQuery(),
                request.getTopK() != null ? request.getTopK() : 5,
                request.getThreshold() != null ? request.getThreshold() : 0.0
        );

        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @GetMapping("/similarity")
    @Operation(summary = "Compute semantic similarity score directly between a specific Resume and Job Description")
    public ResponseEntity<ApiResponse<SemanticSimilarityResponse>> getSemanticSimilarity(
            @RequestParam("resumeId") Long resumeId,
            @RequestParam("jdId") Long jdId) {
        log.info("Computing semantic similarity between resumeId={} and jdId={}", resumeId, jdId);

        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + resumeId));

        JobDescription jd = jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        Double rawScore = vectorStoreService.calculateSimilarity(resumeId, jd.getRawText());
        int calibratedScore = (int) Math.round(rawScore * 100);

        SemanticSimilarityResponse response = SemanticSimilarityResponse.builder()
                .resumeId(resumeId)
                .jdId(jdId)
                .jdTitle(jd.getTitle())
                .resumeFilename(resume.getOriginalFilename())
                .rawSimilarityScore(rawScore)
                .calibratedScore(calibratedScore)
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
