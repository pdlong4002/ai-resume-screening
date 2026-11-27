package com.screenly.matching.service;

import com.screenly.matching.dto.response.RecommendationResponse;

import java.util.List;

/** N26: gợi ý bằng engine chấm điểm (không gọi AI). */
public interface RecommendationService {

    /** Tin đang mở phù hợp nhất với CV (chủ CV / ADMIN). */
    List<RecommendationResponse> recommendJobs(Long resumeId, int limit);

    /** CV trong Kho ứng viên phù hợp nhất với tin, bỏ người đã có trong bảng Tuyển dụng (chủ tin / ADMIN). */
    List<RecommendationResponse> recommendCandidates(Long jdId, int limit);
}
