package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.dto.response.ScoreBreakdown;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class MatchCacheServiceTest {

    @Mock
    private ObjectProvider<RedisTemplate<String, Object>> redisTemplateProvider;

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private ValueOperations<String, Object> valueOperations;

    private ObjectMapper objectMapper;
    private MatchCacheServiceImpl matchCacheService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        matchCacheService = new MatchCacheServiceImpl(redisTemplateProvider, objectMapper);
        ReflectionTestUtils.setField(matchCacheService, "matchTtlSeconds", 86400L);
    }

    @Test
    @DisplayName("get() returns empty when RedisTemplate bean is not available (Graceful Degradation)")
    void get_RedisTemplateNull_ReturnsEmpty() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(null);

        Optional<MatchResponse> result = matchCacheService.get(1L, 2L, "v1");

        assertTrue(result.isEmpty());
    }

    @Test
    @DisplayName("get() returns empty when key not found in cache")
    void get_CacheMiss_ReturnsEmpty() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("match:1:2:v1")).thenReturn(null);

        Optional<MatchResponse> result = matchCacheService.get(1L, 2L, "v1");

        assertTrue(result.isEmpty());
    }

    @Test
    @DisplayName("get() returns MatchResponse when key exists in cache")
    void get_CacheHit_ReturnsMatchResponse() {
        MatchResponse cached = MatchResponse.builder()
                .id(10L)
                .resumeId(1L)
                .jdId(2L)
                .score(88)
                .formulaVersion("v1")
                .breakdown(ScoreBreakdown.builder().skill(90).semantic(85).experience(80).education(100).build())
                .build();

        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("match:1:2:v1")).thenReturn(cached);

        Optional<MatchResponse> result = matchCacheService.get(1L, 2L, "v1");

        assertTrue(result.isPresent());
        assertEquals(88, result.get().getScore());
        assertEquals(10L, result.get().getId());
    }

    @Test
    @DisplayName("get() gracefully catches RedisConnectionFailureException and returns empty without crashing")
    void get_RedisException_GracefulDegradation() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get(anyString())).thenThrow(new RedisConnectionFailureException("Connection refused"));

        Optional<MatchResponse> result = matchCacheService.get(1L, 2L, "v1");

        assertTrue(result.isEmpty());
    }

    @Test
    @DisplayName("put() stores match response with 24h TTL")
    void put_Success() {
        MatchResponse response = MatchResponse.builder()
                .id(10L)
                .resumeId(1L)
                .jdId(2L)
                .score(88)
                .formulaVersion("v1")
                .build();

        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);

        matchCacheService.put(1L, 2L, "v1", response);

        verify(valueOperations).set(eq("match:1:2:v1"), eq(response), eq(Duration.ofSeconds(86400L)));
    }

    @Test
    @DisplayName("put() gracefully handles Redis exception without throwing")
    void put_RedisException_GracefulDegradation() {
        MatchResponse response = MatchResponse.builder().id(10L).build();

        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        doThrow(new RedisConnectionFailureException("Connection timed out"))
                .when(valueOperations).set(anyString(), any(), any(Duration.class));

        assertDoesNotThrow(() -> matchCacheService.put(1L, 2L, "v1", response));
    }

    @Test
    @DisplayName("evict() deletes exact match key")
    void evict_Success() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);

        matchCacheService.evict(1L, 2L, "v1");

        verify(redisTemplate).delete("match:1:2:v1");
    }

    @Test
    @DisplayName("evictByResumeId() finds keys by pattern match:{resumeId}:* and deletes them")
    void evictByResumeId_Success() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.keys("match:5:*")).thenReturn(Set.of("match:5:10:v1", "match:5:20:v1"));

        matchCacheService.evictByResumeId(5L);

        verify(redisTemplate).delete(Set.of("match:5:10:v1", "match:5:20:v1"));
    }

    @Test
    @DisplayName("evictByJdId() finds keys by pattern match:*:{jdId}:* and deletes them")
    void evictByJdId_Success() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.keys("match:*:12:*")).thenReturn(Set.of("match:1:12:v1", "match:2:12:v1"));

        matchCacheService.evictByJdId(12L);

        verify(redisTemplate).delete(Set.of("match:1:12:v1", "match:2:12:v1"));
    }
}
