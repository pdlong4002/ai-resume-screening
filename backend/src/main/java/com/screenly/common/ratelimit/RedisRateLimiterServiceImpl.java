package com.screenly.common.ratelimit;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;

/**
 * Triển khai RateLimiterService dựa trên Redis và thuật toán Sliding Window:
 * - Sử dụng Lua script để đảm bảo tính nguyên tử (Atomic execution, không race condition).
 * - Sử dụng Sorted Set (ZSET) với score là timestamp (milliseconds).
 * - Graceful Degradation (Fail-open): Nếu Redis offline hoặc lỗi mạng, tự động cho phép request đi qua.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RedisRateLimiterServiceImpl implements RateLimiterService {

    /**
     * StringRedisTemplate (bean có sẵn của Boot): tham số Lua phải là chuỗi số thường. RedisTemplate JSON serialize
     * chúng thành "\"123\"", tonumber() trả nil và script lỗi, nên trước đây rate limit luôn fail-open (F18).
     */
    private final ObjectProvider<StringRedisTemplate> redisTemplateProvider;

    private static final String SLIDING_WINDOW_LUA = """
            local key = KEYS[1]
            local now = tonumber(ARGV[1])
            local window = tonumber(ARGV[2])
            local limit = tonumber(ARGV[3])
            local clearBefore = now - window

            -- 1. Xóa các request cũ nằm ngoài cửa sổ thời gian
            redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)

            -- 2. Đếm số request hiện tại trong cửa sổ
            local current = redis.call('ZCARD', key)

            if current < limit then
                -- 3. Ghi nhận request mới vào Sorted Set (member duy nhất dùng now + random)
                local member = tostring(now) .. '-' .. tostring(math.random(1000, 9999))
                redis.call('ZADD', key, now, member)
                redis.call('PEXPIRE', key, window)
                return {1, limit - current - 1, 0}
            else
                -- 4. Vượt hạn mức: lấy timestamp request cũ nhất để tính thời gian cần chờ
                local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
                local retryAfter = 1
                if oldest and #oldest >= 2 then
                    local oldestScore = tonumber(oldest[2])
                    retryAfter = math.ceil((oldestScore + window - now) / 1000)
                    if retryAfter < 1 then retryAfter = 1 end
                end
                return {0, 0, retryAfter}
            end
            """;

    private final DefaultRedisScript<List> redisScript = new DefaultRedisScript<>(SLIDING_WINDOW_LUA, List.class);

    @Override
    @SuppressWarnings("unchecked")
    public RateLimitResult tryAcquire(String key, int limit, int durationInSeconds) {
        StringRedisTemplate redis = redisTemplateProvider.getIfAvailable();
        if (redis == null) {
            log.debug("RedisTemplate unavailable for rate limiting. Allowing request for key [{}] (fail-open)", key);
            return RateLimitResult.allowed(limit - 1);
        }

        long nowMs = System.currentTimeMillis();
        long windowMs = durationInSeconds * 1000L;

        try {
            List<Object> result = redis.execute(
                    redisScript,
                    Collections.singletonList(key),
                    String.valueOf(nowMs),
                    String.valueOf(windowMs),
                    String.valueOf(limit)
            );

            if (result == null || result.isEmpty()) {
                return RateLimitResult.allowed(limit - 1);
            }

            long allowedFlag = toLong(result.get(0));
            long remaining = result.size() > 1 ? toLong(result.get(1)) : 0L;
            long retryAfter = result.size() > 2 ? toLong(result.get(2)) : 0L;

            if (allowedFlag == 1L) {
                return RateLimitResult.allowed(remaining);
            } else {
                return RateLimitResult.rejected(retryAfter);
            }
        } catch (Exception e) {
            log.warn("Redis rate limiter execution failed for key [{}]: {}. Gracefully allowing request (fail-open).",
                    key, e.getMessage());
            return RateLimitResult.allowed(limit - 1);
        }
    }

    private long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value != null) {
            try {
                return Long.parseLong(value.toString());
            } catch (NumberFormatException ignored) {
            }
        }
        return 0L;
    }
}
