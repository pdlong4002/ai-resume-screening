package com.screenly.ai.retry;

import com.screenly.ai.metrics.AiMetrics;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.net.SocketTimeoutException;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class LlmRetryExecutorTest {

    private LlmRetryProperties properties;
    private LlmRetryExecutor retryExecutor;
    private AiMetrics metrics;

    @BeforeEach
    void setUp() {
        properties = new LlmRetryProperties();
        properties.setMaxAttempts(3);
        properties.setInitialDelayMs(10); // Low delay for fast unit tests
        properties.setMultiplier(2.0);
        properties.setMaxDelayMs(50);
        properties.setJitter(false);

        metrics = AiMetrics.inMemory();
        retryExecutor = new LlmRetryExecutor(properties, metrics);
    }

    @Test
    void executeWithRetry_succeedsImmediately_returnsResult() {
        AtomicInteger callCount = new AtomicInteger(0);

        String result = retryExecutor.executeWithRetry(() -> {
            callCount.incrementAndGet();
            return "SUCCESS";
        }, "testImmediate");

        assertEquals("SUCCESS", result);
        assertEquals(1, callCount.get());
    }

    @Test
    void executeWithRetry_recoversAfterTransientError_returnsResult() {
        AtomicInteger callCount = new AtomicInteger(0);

        String result = retryExecutor.executeWithRetry(() -> {
            int count = callCount.incrementAndGet();
            if (count < 2) {
                // Simulate HTTP 429 Too Many Requests
                throw new WebClientResponseException(
                        HttpStatus.TOO_MANY_REQUESTS.value(),
                        "Too Many Requests: Rate limit exceeded",
                        null, null, null
                );
            }
            return "RECOVERED";
        }, "testTransientRecovery");

        assertEquals("RECOVERED", result);
        assertEquals(2, callCount.get());
    }

    @Test
    void executeWithRetry_recoversFromSocketTimeout_returnsResult() {
        AtomicInteger callCount = new AtomicInteger(0);

        String result = retryExecutor.executeWithRetry(() -> {
            int count = callCount.incrementAndGet();
            if (count == 1) {
                throw new ResourceAccessException("Read timed out", new SocketTimeoutException("Read timed out"));
            }
            return "TIMEOUT_RECOVERED";
        }, "testTimeoutRecovery");

        assertEquals("TIMEOUT_RECOVERED", result);
        assertEquals(2, callCount.get());
    }

    @Test
    void executeWithRetry_nonTransientError_failsImmediatelyWithoutRetry() {
        AtomicInteger callCount = new AtomicInteger(0);

        AppException ex = assertThrows(AppException.class, () -> {
            retryExecutor.executeWithRetry(() -> {
                callCount.incrementAndGet();
                throw new AppException(ErrorCode.INVALID_INPUT, "Bad request payload");
            }, "testNonTransient");
        });

        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
        assertEquals(1, callCount.get(), "Non-transient error must not be retried");
    }

    @Test
    void executeWithRetry_exhaustsAllAttempts_throwsAppException() {
        AtomicInteger callCount = new AtomicInteger(0);

        AppException ex = assertThrows(AppException.class, () -> {
            retryExecutor.executeWithRetry(() -> {
                callCount.incrementAndGet();
                throw new WebClientResponseException(
                        HttpStatus.SERVICE_UNAVAILABLE.value(),
                        "Service Unavailable",
                        null, null, null
                );
            }, "testExhaustion");
        });

        assertEquals(ErrorCode.AI_PROCESSING_ERROR, ex.getErrorCode());
        assertEquals(3, callCount.get(), "Must try up to maxAttempts");
    }

    @Test
    void isTransientError_detectsVariousTransientScenarios() {
        assertTrue(retryExecutor.isTransientError(
                new WebClientResponseException(429, "Too Many Requests", null, null, null)));
        assertTrue(retryExecutor.isTransientError(
                new WebClientResponseException(503, "Service Unavailable", null, null, null)));
        assertTrue(retryExecutor.isTransientError(
                new RuntimeException("Resource has been exhausted (e.g. check quota)")));
        assertTrue(retryExecutor.isTransientError(
                new ResourceAccessException("Connection timed out")));
        assertTrue(retryExecutor.isTransientError(
                new SocketTimeoutException("Read timed out")));

        // Non-transient errors
        assertFalse(retryExecutor.isTransientError(
                new WebClientResponseException(400, "Bad Request", null, null, null)));
        assertFalse(retryExecutor.isTransientError(
                new WebClientResponseException(401, "Unauthorized", null, null, null)));
        assertFalse(retryExecutor.isTransientError(
                new WebClientResponseException(404, "Not Found", null, null, null)));
        assertFalse(retryExecutor.isTransientError(
                new NullPointerException("Null pointer in code")));
    }

    @Test
    void computeDelay_calculatesExponentialBackoffCorrectly() {
        properties.setInitialDelayMs(1000);
        properties.setMultiplier(2.0);
        properties.setMaxDelayMs(5000);
        properties.setJitter(false);

        assertEquals(1000, retryExecutor.computeDelay(1));
        assertEquals(2000, retryExecutor.computeDelay(2));
        assertEquals(4000, retryExecutor.computeDelay(3));
        assertEquals(5000, retryExecutor.computeDelay(4), "Must be capped at maxDelayMs");
    }

    // ===== A9 (G46): metrics =====

    @Test
    void metrics_RecordRetriesAndOneTimedCallPerOperation() {
        AtomicInteger callCount = new AtomicInteger(0);
        retryExecutor.executeWithRetry(() -> {
            if (callCount.incrementAndGet() < 3) {
                throw new WebClientResponseException(HttpStatus.TOO_MANY_REQUESTS.value(), "429", null, null, null);
            }
            return "OK";
        }, "extractJson:Test");

        assertEquals(2.0, metrics.registry().get(AiMetrics.RETRIES).tag("operation", "extractJson:Test").counter().count());
        assertEquals(1L, metrics.registry().get(AiMetrics.CALL)
                .tag("operation", "extractJson:Test").tag("outcome", "success").timer().count());
    }

    @Test
    void metrics_FailedCallIsTimedAsFailure() {
        assertThrows(AppException.class, () -> retryExecutor.executeWithRetry(() -> {
            throw new IllegalArgumentException("bad input");
        }, "generate"));

        assertEquals(1L, metrics.registry().get(AiMetrics.CALL)
                .tag("operation", "generate").tag("outcome", "failure").timer().count());
    }

    /** N22: hết hạn mức ngày (429 + per day) thì báo AI_QUOTA_EXHAUSTED ngay, không thử lại; 429 theo phút vẫn thử lại. */
    @Test
    void dailyQuota429_FailsFastWithQuotaError() {
        AtomicInteger calls = new AtomicInteger();
        AppException ex = assertThrows(AppException.class, () -> retryExecutor.executeWithRetry(() -> {
            calls.incrementAndGet();
            throw new RuntimeException("429: Quota exceeded ... quotaId: GenerateRequestsPerDayPerProjectPerModel-FreeTier");
        }, "extractJson"));
        assertEquals(ErrorCode.AI_QUOTA_EXHAUSTED, ex.getErrorCode());
        assertEquals(1, calls.get());
        assertFalse(LlmRetryExecutor.isDailyQuotaExhausted(new RuntimeException("429: requests per minute exceeded")));
    }
}
