package com.screenly.matching.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.common.dto.PageResponse;
import com.screenly.common.ratelimit.RateLimit;
import com.screenly.matching.dto.request.SemanticSearchRequest;
import com.screenly.matching.dto.response.SemanticSearchResultDto;
import com.screenly.matching.dto.response.SemanticSimilarityResponse;
import com.screenly.resume.service.ResumeService;
import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.CvRewriteResponse;
import com.screenly.matching.dto.response.RecommendationResponse;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.service.MatchingService;
import com.screenly.matching.service.CvRewriteService;
import com.screenly.matching.service.RecommendationService;
import com.screenly.matching.service.MatchSimulationService;
import com.screenly.matching.service.ScoreHistoryService;
import com.screenly.matching.dto.response.ScoreHistoryResponse;
import com.screenly.matching.dto.request.SkillListRequest;
import com.screenly.matching.dto.response.SimulationResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
@Tag(name = "Matching & Semantic Search", description = "Deterministic scoring, AI explanation, and semantic vector search APIs")
public class MatchingController {

    private final MatchingService matchingService;
    private final ResumeService resumeService;
    private final MatchSimulationService matchSimulationService;
    private final CvRewriteService cvRewriteService;
    private final RecommendationService recommendationService;
    private final ScoreHistoryService scoreHistoryService;

    @RateLimit(limit = 15, durationInSeconds = 60, key = "match.calculate")
    @PostMapping
    @Operation(summary = "Match candidate resume against a job description with deterministic scoring & AI explanation")
    public ResponseEntity<ApiResponse<MatchResponse>> matchResumeWithJd(
            @Valid @RequestBody MatchRequest request) {
        log.info("REST request to match resumeId={} with jdId={}", request.getResumeId(), request.getJdId());
        MatchResponse response = matchingService.matchResumeWithJd(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Match calculated successfully", response));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get match result by ID")
    public ResponseEntity<ApiResponse<MatchResponse>> getMatchById(@PathVariable("id") Long id) {
        log.info("REST request to get match result id={}", id);
        MatchResponse response = matchingService.getMatchById(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/history")
    @Operation(summary = "Score history across the versions of a resume (v1 -> v2 -> ...), grouped by JD (N10)")
    public ResponseEntity<ApiResponse<ScoreHistoryResponse>> getScoreHistory(@RequestParam("resumeId") Long resumeId) {
        return ResponseEntity.ok(ApiResponse.success(scoreHistoryService.getHistory(resumeId)));
    }

    @GetMapping("/me")
    @Operation(summary = "Get all match results belonging to the currently authenticated candidate")
    public ResponseEntity<ApiResponse<PageResponse<MatchResponse>>> getMyMatches(
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        log.info("REST request to get match results for current user: page={}, size={}", page, size);
        PageResponse<MatchResponse> responses = matchingService.getMyMatches(page, size);
        return ResponseEntity.ok(ApiResponse.success(responses));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete match result by ID")
    public ResponseEntity<ApiResponse<Void>> deleteMatch(@PathVariable("id") Long id) {
        log.info("REST request to delete match result id={}", id);
        matchingService.deleteMatch(id);
        return ResponseEntity.ok(ApiResponse.success("Match result deleted successfully", null));
    }

    @GetMapping("/recommend/jobs")
    @Operation(summary = "N26: tin đang mở phù hợp nhất với một CV (chủ CV; engine chấm, không gọi AI)")
    public ResponseEntity<ApiResponse<List<RecommendationResponse>>> recommendJobs(
            @RequestParam("resumeId") Long resumeId, @RequestParam(name = "limit", defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(recommendationService.recommendJobs(resumeId, limit)));
    }

    @GetMapping("/recommend/candidates")
    @Operation(summary = "N26: ứng viên trong Kho phù hợp nhất với một tin, chưa có trong bảng Tuyển dụng (chủ tin; không gọi AI)")
    public ResponseEntity<ApiResponse<List<RecommendationResponse>>> recommendCandidates(
            @RequestParam("jdId") Long jdId, @RequestParam(name = "limit", defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(recommendationService.recommendCandidates(jdId, limit)));
    }

    @RateLimit(limit = 5, durationInSeconds = 60, key = "match.rewrite")
    @PostMapping("/{id}/rewrite-suggestions")
    @Operation(summary = "N2: AI rewrites CV bullet points for this job (owner only; no new skills or numbers, score unchanged)")
    public ResponseEntity<ApiResponse<CvRewriteResponse>> rewriteSuggestions(
            @PathVariable("id") Long id, @RequestParam(name = "refresh", defaultValue = "false") boolean refresh) {
        return ResponseEntity.ok(ApiResponse.success(cvRewriteService.suggest(id, refresh)));
    }

    @PostMapping("/{id}/simulate")
    @Operation(summary = "What-If: score if the candidate also had the given JD skills (deterministic engine, no LLM)")
    public ResponseEntity<ApiResponse<SimulationResponse>> simulate(
            @PathVariable("id") Long id,
            @Valid @RequestBody SkillListRequest request) {
        SimulationResponse response = matchSimulationService.simulate(id, request.getSkills());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/{id}/claimed-skills")
    @Operation(summary = "Set the skills the candidate self-declares. Official score is unchanged; 'scoreWithClaims' is stored")
    public ResponseEntity<ApiResponse<SimulationResponse>> updateClaimedSkills(
            @PathVariable("id") Long id,
            @Valid @RequestBody SkillListRequest request) {
        log.info("REST request to update claimed skills on match id={} ({} skills)", id, request.getSkills().size());
        SimulationResponse response = matchSimulationService.updateClaimedSkills(id, request.getSkills());
        return ResponseEntity.ok(ApiResponse.success("Claimed skills updated", response));
    }

    @PostMapping("/semantic-search")
    @Operation(summary = "Search similar resumes (RECRUITER/ADMIN only; recruiters only see their own resumes)")
    public ResponseEntity<ApiResponse<List<SemanticSearchResultDto>>> searchSimilarResumes(
            @Valid @RequestBody SemanticSearchRequest request) {
        // Không log nội dung query: có thể chứa dữ liệu cá nhân
        log.info("Executing semantic search: topK={}, threshold={}", request.getTopK(), request.getThreshold());

        List<SemanticSearchResultDto> results = resumeService.semanticSearch(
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
        // Kiểm tra quyền truy cập cặp (CV, JD) nằm trong service (F13)
        SemanticSimilarityResponse response = matchingService.getSemanticSimilarity(resumeId, jdId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
