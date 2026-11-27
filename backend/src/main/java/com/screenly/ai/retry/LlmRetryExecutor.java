package com.screenly.ai.retry;

import com.screenly.ai.metrics.AiMetrics;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.io.IOException;
import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;

@Slf4j
@Component
@RequiredArgsConstructor
public class LlmRetryExecutor {

    private final LlmRetryProperties properties;
    private final AiMetrics metrics;

    /**
     * Thực thi một tác vụ gọi LLM kèm cơ chế Retry Exponential Backoff.
     *
     * @param action        Tác vụ cần gọi (lambda)
     * @param operationName Tên định danh tác vụ để log (vd: "extractResume", "matchExplanation")
     * @param <T>           Kiểu dữ liệu trả về
     * @return Kết quả từ action
     */
    public <T> T executeWithRetry(Supplier<T> action, String operationName) {
        long start = System.nanoTime();
        boolean success = false;
        try {
            T result = runWithRetry(action, operationName);
            success = true;
            return result;
        } finally {
            // A9: độ trễ tính cả thời gian chờ giữa các lần retry, đúng với thời gian người dùng phải đợi
            metrics.recordCall(operationName, System.nanoTime() - start, success);
        }
    }

    private <T> T runWithRetry(Supplier<T> action, String operationName) {
        int attempt = 0;
        int maxAttempts = Math.max(1, properties.getMaxAttempts());

        while (true) {
            attempt++;
            try {
                return action.get();
            } catch (Exception ex) {
                // N22: hết hạn mức trong ngày thì thử lại vô ích; báo lỗi rõ ràng ngay
                if (isDailyQuotaExhausted(ex)) {
                    log.warn("Gemini daily quota exhausted during LLM operation '{}'", operationName);
                    throw new AppException(ErrorCode.AI_QUOTA_EXHAUSTED);
                }
                boolean isTransient = isTransientError(ex);

                if (attempt >= maxAttempts || !isTransient) {
                    if (attempt >= maxAttempts && isTransient) {
                        log.error("Exhausted all {} retry attempts for LLM operation '{}'. Final error: {}",
                                maxAttempts, operationName, ex.getMessage());
                    }
                    if (ex instanceof AppException appEx) {
                        throw appEx;
                    }
                    throw new AppException(ErrorCode.AI_PROCESSING_ERROR,
                            "LLM operation '" + operationName + "' failed: " + ex.getMessage());
                }

                long delayMs = computeDelay(attempt);
                metrics.recordRetry(operationName);
                log.warn("Transient error during LLM operation '{}' (attempt {}/{}): {}. Retrying in {}ms...",
                        operationName, attempt, maxAttempts, ex.getMessage(), delayMs);

                try {
                    Thread.sleep(delayMs);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw new AppException(ErrorCode.AI_PROCESSING_ERROR,
                            "LLM retry interrupted for operation '" + operationName + "'");
                }
            }
        }
    }

    /**
     * Xác định xem một ngoại lệ có phải là lỗi tạm thời có thể retry được hay không:
     * - HTTP 429 Too Many Requests (Rate limit/Quota)
     * - HTTP 5xx Server Errors (500, 502, 503, 504)
     * - Network/Socket Timeout, Connection Refused
     */
    /**
     * N22: Gemini trả 429 RESOURCE_EXHAUSTED kèm "per day" khi hết hạn mức ngày của gói miễn phí (khác giới hạn theo phút,
     * vẫn thử lại được). Dò trong message của cả chuỗi nguyên nhân vì mỗi client bọc lỗi một kiểu.
     */
    static boolean isDailyQuotaExhausted(Throwable t) {
        for (Throwable c = t; c != null; c = c.getCause() == c ? null : c.getCause()) {
            String m = c.getMessage();
            if (m != null && m.contains("429") && (m.contains("PerDay") || m.contains("per day"))) {
                return true;
            }
        }
        return false;
    }

    public boolean isTransientError(Throwable t) {
        if (t == null) return false;

        // Check WebClientResponseException (WebClient)
        if (t instanceof WebClientResponseException wcre) {
            int status = wcre.getStatusCode().value();
            if (status == 429 || (status >= 500 && status <= 599)) {
                return true;
            }
        }

        // Check RestClientResponseException (RestTemplate / RestClient)
        if (t instanceof RestClientResponseException rcre) {
            int status = rcre.getStatusCode().value();
            if (status == 429 || (status >= 500 && status <= 599)) {
                return true;
            }
        }

        // Check standard HTTP client exceptions
        if (t instanceof HttpClientErrorException.TooManyRequests || t instanceof HttpServerErrorException) {
            return true;
        }

        // Check Network & IO exceptions
        if (t instanceof ResourceAccessException || t instanceof SocketTimeoutException
                || t instanceof ConnectException || t instanceof TimeoutException) {
            return true;
        }

        String msg = t.getMessage();
        if (msg != null) {
            String lower = msg.toLowerCase();
            if (lower.contains("429") || lower.contains("resource_exhausted") || lower.contains("exhausted")
                    || lower.contains("rate limit") || lower.contains("too many requests")
                    || lower.contains("quota") || lower.contains("503")
                    || lower.contains("service unavailable") || lower.contains("502")
                    || lower.contains("bad gateway") || lower.contains("504")
                    || lower.contains("gateway timeout") || lower.contains("timed out")
                    || lower.contains("connection refused") || lower.contains("temporarily unavailable")
                    || lower.contains("empty response")) {
                return true;
            }
        }

        // Recursively inspect root causes
        if (t.getCause() != null && t.getCause() != t) {
            return isTransientError(t.getCause());
        }

        return false;
    }

    /**
     * Tính toán thời gian backoff theo cấp số nhân kèm Jitter ngẫu nhiên.
     */
    public long computeDelay(int attempt) {
        long baseDelay = (long) (properties.getInitialDelayMs() * Math.pow(properties.getMultiplier(), attempt - 1));
        long cappedDelay = Math.min(baseDelay, properties.getMaxDelayMs());

        if (!properties.isJitter()) {
            return Math.max(100, cappedDelay);
        }

        // Jitter factor between 0.8 and 1.2 (+/- 20%)
        double jitterFactor = 0.8 + (ThreadLocalRandom.current().nextDouble() * 0.4);
        return Math.max(100, (long) (cappedDelay * jitterFactor));
    }
}
