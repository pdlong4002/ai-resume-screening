package com.screenly.common.ratelimit;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class RateLimitResult {

    private final boolean allowed;
    private final long remaining;
    private final long retryAfterSeconds;

    public static RateLimitResult allowed(long remaining) {
        return new RateLimitResult(true, Math.max(0, remaining), 0);
    }

    public static RateLimitResult rejected(long retryAfterSeconds) {
        return new RateLimitResult(false, 0, Math.max(1, retryAfterSeconds));
    }
}
