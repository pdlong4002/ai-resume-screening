package com.screenly.matching.service;

import com.screenly.matching.dto.response.MatchResponse;

import java.util.Optional;

/**
 * Service quản lý bộ nhớ đệm (Redis Cache) cho kết quả so khớp Resume và JD.
 * Tuân thủ cấu trúc key: match:{resumeId}:{jdId}:{formulaVersion} và TTL 24h.
 * Đảm bảo Graceful Degradation: Nếu Redis gặp sự cố hoặc offline, trả về Optional.empty()
 * và bỏ qua lỗi mà không gây crash ứng dụng.
 */
public interface MatchCacheService {

    /**
     * Lấy kết quả so khớp từ Redis Cache theo key match:{resumeId}:{jdId}:{formulaVersion}.
     *
     * @param resumeId       ID của CV
     * @param jdId           ID của Job Description
     * @param formulaVersion Phiên bản công thức tính điểm (ví dụ: "v1")
     * @return Optional chứa MatchResponse nếu cache hit; Optional.empty() nếu cache miss hoặc Redis offline
     */
    Optional<MatchResponse> get(Long resumeId, Long jdId, String formulaVersion);

    /**
     * Lưu kết quả so khớp vào Redis Cache với TTL cấu hình (mặc định 24 giờ).
     *
     * @param resumeId       ID của CV
     * @param jdId           ID của Job Description
     * @param formulaVersion Phiên bản công thức tính điểm
     * @param response       Dữ liệu kết quả so khớp cần lưu
     */
    void put(Long resumeId, Long jdId, String formulaVersion, MatchResponse response);

    /**
     * Xóa cache của một kết quả so khớp cụ thể.
     *
     * @param resumeId       ID của CV
     * @param jdId           ID của Job Description
     * @param formulaVersion Phiên bản công thức tính điểm
     */
    void evict(Long resumeId, Long jdId, String formulaVersion);

    /**
     * Cache Invalidation: Xóa toàn bộ kết quả so khớp liên quan đến một CV cụ thể khi CV bị xóa hoặc cập nhật.
     * Key pattern: match:{resumeId}:*
     *
     * @param resumeId ID của CV
     */
    void evictByResumeId(Long resumeId);

    /**
     * Cache Invalidation: Xóa toàn bộ kết quả so khớp liên quan đến một JD cụ thể khi JD bị xóa hoặc cập nhật.
     * Key pattern: match:*:{jdId}:*
     *
     * @param jdId ID của Job Description
     */
    void evictByJdId(Long jdId);
}
