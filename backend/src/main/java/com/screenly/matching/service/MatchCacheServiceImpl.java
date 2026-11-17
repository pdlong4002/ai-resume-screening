package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.matching.dto.response.MatchResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Optional;
import java.util.Set;

/**
 * Triển khai MatchCacheService sử dụng RedisTemplate:
 * - Format key: match:{resumeId}:{jdId}:{formulaVersion}
 * - TTL mặc định: 24 giờ (86400s)
 * - Tự động fallback an toàn (Graceful Degradation) khi Redis offline hoặc không thể kết nối.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MatchCacheServiceImpl implements MatchCacheService {

    private final ObjectProvider<RedisTemplate<String, Object>> redisTemplateProvider;
    private final ObjectMapper objectMapper;

    @Value("${screenly.cache.match-ttl-seconds:86400}")
    private long matchTtlSeconds;

    private RedisTemplate<String, Object> getRedisTemplate() {
        return redisTemplateProvider.getIfAvailable();
    }

    private String buildKey(Long resumeId, Long jdId, String formulaVersion) {
        return String.format("match:%d:%d:%s", resumeId, jdId, (formulaVersion != null && !formulaVersion.isBlank()) ? formulaVersion : "v3");
    }

    @Override
    public Optional<MatchResponse> get(Long resumeId, Long jdId, String formulaVersion) {
        RedisTemplate<String, Object> redis = getRedisTemplate();
        if (redis == null) {
            return Optional.empty();
        }

        String key = buildKey(resumeId, jdId, formulaVersion);
        try {
            Object raw = redis.opsForValue().get(key);
            if (raw == null) {
                return Optional.empty();
            }
            if (raw instanceof MatchResponse matchResponse) {
                return Optional.of(matchResponse);
            }
            MatchResponse mapped = objectMapper.convertValue(raw, MatchResponse.class);
            return Optional.ofNullable(mapped);
        } catch (Exception e) {
            log.warn("Redis GET failed for key [{}]: {}. Gracefully falling back to database.", key, e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public void put(Long resumeId, Long jdId, String formulaVersion, MatchResponse response) {
        RedisTemplate<String, Object> redis = getRedisTemplate();
        if (redis == null || response == null) {
            return;
        }

        String key = buildKey(resumeId, jdId, formulaVersion);
        try {
            redis.opsForValue().set(key, response, Duration.ofSeconds(matchTtlSeconds));
            log.debug("Successfully cached match result: key={}, ttl={}s", key, matchTtlSeconds);
        } catch (Exception e) {
            log.warn("Redis PUT failed for key [{}]: {}. Proceeding without updating cache.", key, e.getMessage());
        }
    }

    @Override
    public void evict(Long resumeId, Long jdId, String formulaVersion) {
        RedisTemplate<String, Object> redis = getRedisTemplate();
        if (redis == null) {
            return;
        }

        String key = buildKey(resumeId, jdId, formulaVersion);
        try {
            redis.delete(key);
            log.debug("Evicted match cache key: {}", key);
        } catch (Exception e) {
            log.warn("Redis EVICT failed for key [{}]: {}. Proceeding.", key, e.getMessage());
        }
    }

    @Override
    public void evictByResumeId(Long resumeId) {
        RedisTemplate<String, Object> redis = getRedisTemplate();
        if (redis == null || resumeId == null) {
            return;
        }

        String pattern = String.format("match:%d:*", resumeId);
        evictByPattern(redis, pattern);
    }

    @Override
    public void evictByJdId(Long jdId) {
        RedisTemplate<String, Object> redis = getRedisTemplate();
        if (redis == null || jdId == null) {
            return;
        }

        String pattern = String.format("match:*:%d:*", jdId);
        evictByPattern(redis, pattern);
    }

    private void evictByPattern(RedisTemplate<String, Object> redis, String pattern) {
        try {
            Set<String> keys = redis.keys(pattern);
            if (keys != null && !keys.isEmpty()) {
                redis.delete(keys);
                log.info("Evicted {} match cache keys matching pattern [{}]", keys.size(), pattern);
            }
        } catch (Exception e) {
            log.warn("Redis EVICT pattern failed for pattern [{}]: {}. Proceeding.", pattern, e.getMessage());
        }
    }
}
