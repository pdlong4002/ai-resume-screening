package com.screenly.matching.dto.response;

import java.util.List;

/**
 * N26: một gợi ý (việc làm cho CV, hoặc ứng viên cho tin). Điểm do ScoringEngine tính trên skill / kinh nghiệm / học vấn
 * (bỏ phần semantic để không gọi embedding), nên có thể khác điểm so khớp đầy đủ.
 *
 * @param id     jdId (gợi ý việc làm) hoặc resumeId (gợi ý ứng viên)
 * @param title  tên tin, hoặc tên ứng viên / tên file CV
 */
public record RecommendationResponse(Long id, String title, int score, List<String> matched, List<String> missing) {
}
