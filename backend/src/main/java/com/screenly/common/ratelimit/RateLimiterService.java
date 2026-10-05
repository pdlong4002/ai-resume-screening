package com.screenly.common.ratelimit;

/**
 * Service quản lý giới hạn tần suất gọi API (Rate Limiting) trên Redis.
 */
public interface RateLimiterService {

    /**
     * Thử kiểm tra và tiêu thụ 1 lượt gọi API theo key, hạn mức limit, và khoảng thời gian durationInSeconds.
     *
     * @param key               Key định danh (ví dụ: rate_limit:user:1:ResumeController.uploadResume)
     * @param limit             Số request tối đa trong cửa sổ thời gian
     * @param durationInSeconds Độ dài cửa sổ thời gian (giây)
     * @return RateLimitResult chứa trạng thái (allowed, remaining, retryAfterSeconds)
     */
    RateLimitResult tryAcquire(String key, int limit, int durationInSeconds);
}
