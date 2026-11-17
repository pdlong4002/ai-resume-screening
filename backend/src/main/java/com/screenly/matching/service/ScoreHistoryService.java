package com.screenly.matching.service;

import com.screenly.matching.dto.response.ScoreHistoryResponse;

/** N10: lịch sử điểm theo phiên bản CV. */
public interface ScoreHistoryService {

    /** Điểm qua từng phiên bản của chuỗi chứa CV này. Kiểm tra quyền xem CV. */
    ScoreHistoryResponse getHistory(Long resumeId);

    /**
     * Match bản CV mới với các JD gần nhất mà bản cũ đã match (tối đa {@code screenly.matching.rematch-limit}).
     * Chạy tuần tự, ngoài transaction; JD nào lỗi thì bỏ qua và làm tiếp. Trả về số JD match thành công.
     */
    int rematchNewVersion(Long resumeId, Long previousResumeId);
}
