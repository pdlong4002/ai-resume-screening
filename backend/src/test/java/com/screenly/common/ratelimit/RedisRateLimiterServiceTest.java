package com.screenly.common.ratelimit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class RedisRateLimiterServiceTest {

    @Mock
    private ObjectProvider<RedisTemplate<String, Object>> redisTemplateProvider;

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    private RedisRateLimiterServiceImpl rateLimiterService;

    @BeforeEach
    void setUp() {
        rateLimiterService = new RedisRateLimiterServiceImpl(redisTemplateProvider);
    }

    @Test
    @DisplayName("tryAcquire() allows request when RedisTemplate is null (Graceful Fail-Open)")
    void tryAcquire_NullRedisTemplate_Allowed() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(null);

        RateLimitResult result = rateLimiterService.tryAcquire("key:test", 10, 60);

        assertTrue(result.isAllowed());
        assertEquals(9, result.getRemaining());
    }

    @Test
    @DisplayName("tryAcquire() allows request when Lua script returns allowed=1")
    void tryAcquire_Allowed() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(DefaultRedisScript.class), anyList(), any(), any(), any()))
                .thenReturn(List.of(1L, 7L, 0L));

        RateLimitResult result = rateLimiterService.tryAcquire("key:test", 10, 60);

        assertTrue(result.isAllowed());
        assertEquals(7, result.getRemaining());
        assertEquals(0, result.getRetryAfterSeconds());
    }

    @Test
    @DisplayName("tryAcquire() rejects request and returns retryAfter when Lua script returns allowed=0")
    void tryAcquire_Rejected() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(DefaultRedisScript.class), anyList(), any(), any(), any()))
                .thenReturn(List.of(0L, 0L, 42L));

        RateLimitResult result = rateLimiterService.tryAcquire("key:test", 10, 60);

        assertFalse(result.isAllowed());
        assertEquals(0, result.getRemaining());
        assertEquals(42, result.getRetryAfterSeconds());
    }

    @Test
    @DisplayName("tryAcquire() gracefully allows request (fail-open) when Redis throws ConnectionFailureException")
    void tryAcquire_RedisException_GracefulFailOpen() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(DefaultRedisScript.class), anyList(), any(), any(), any()))
                .thenThrow(new RedisConnectionFailureException("Connection refused"));

        RateLimitResult result = rateLimiterService.tryAcquire("key:test", 10, 60);

        assertTrue(result.isAllowed());
        assertEquals(9, result.getRemaining());
    }
}
