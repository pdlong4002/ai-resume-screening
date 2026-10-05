package com.screenly.common.exception;

import lombok.Getter;

/**
 * Ngoại lệ ném ra khi tần suất gọi API vượt quá hạn mức (HTTP 429 Too Many Requests).
 * Chứa số giây cần chờ (retryAfterSeconds) để gửi header Retry-After.
 */
@Getter
public class RateLimitExceededException extends AppException {

    private final long retryAfterSeconds;

    public RateLimitExceededException(long retryAfterSeconds) {
        super(ErrorCode.RATE_LIMIT_EXCEEDED,
                String.format("Rate limit exceeded. Please wait %d second(s) before trying again.", retryAfterSeconds));
        this.retryAfterSeconds = retryAfterSeconds;
    }
}
