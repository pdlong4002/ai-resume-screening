package com.screenly.matching.service;

import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.MatchResponse;

import java.util.List;
import com.screenly.common.dto.PageResponse;
import com.screenly.matching.dto.response.SemanticSimilarityResponse;

public interface MatchingService {

    /**
     * Matches a candidate resume against a job description.
     * Computes deterministic 4-component score and generates transparent AI explanation.
     * Idempotent: returns existing match result if already computed for the current formula version.
     *
     * @param request Match request containing resumeId and jdId
     * @return Complete match response with score, breakdown, skills, and AI explanation
     */
    MatchResponse matchResumeWithJd(MatchRequest request);

    /**
     * Matches a candidate resume against a job description internally without requiring user security context.
     * Used by batch screening workers and system processes.
     */
    MatchResponse matchResumeWithJdInternal(Long resumeId, Long jdId);

    /**
     * Retrieves a match result by ID with strict ownership authorization.
     *
     * @param id Match result ID
     * @return Complete match response
     */
    MatchResponse getMatchById(Long id);

    /**
     * Retrieves all match results belonging to the currently authenticated candidate.
     *
     * @return List of match responses ordered by createdAt DESC
     */
    PageResponse<MatchResponse> getMyMatches(int page, int size);

    /**
     * Deletes a match result by ID with strict ownership authorization.
     *
     * @param id Match result ID
     */
    void deleteMatch(Long id);

    /**
     * Tính semantic similarity giữa một CV và một JD, có kiểm tra quyền giống như xem match.
     */
    SemanticSimilarityResponse getSemanticSimilarity(Long resumeId, Long jdId);
}
