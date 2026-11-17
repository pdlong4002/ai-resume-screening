package com.screenly.ai.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

/**
 * A9 (G46): số đo chi phí và độ trễ của các lời gọi AI, xem qua {@code /actuator/metrics/<tên>}.
 * <ul>
 *   <li>{@value #CALL}: thời gian mỗi lời gọi (gồm cả các lần retry), tag {@code operation}, {@code outcome}.</li>
 *   <li>{@value #RETRIES}: số lần retry vì lỗi tạm thời (429, 5xx, timeout), tag {@code operation}.</li>
 *   <li>{@value #TOKENS}: token Gemini báo về, tag {@code operation}, {@code type} = input | output.</li>
 *   <li>{@value #EMBEDDING_QUERY}: vector câu truy vấn lấy từ cache hay phải gọi API (P2), tag {@code result} = hit | miss.</li>
 * </ul>
 * Tag {@code operation} có số giá trị cố định ({@code extractJson:ResumeStructuredData}, {@code explainJson:...},
 * {@code generate}), không chứa dữ liệu người dùng.
 */
@Component
public class AiMetrics {

    public static final String CALL = "screenly.ai.call";
    public static final String RETRIES = "screenly.ai.retries";
    public static final String TOKENS = "screenly.ai.tokens";
    public static final String EMBEDDING_QUERY = "screenly.ai.embedding.query";

    private final MeterRegistry registry;

    public AiMetrics(MeterRegistry registry) {
        this.registry = registry;
    }

    /** Bản ghi vào registry trong RAM, cho test hoặc nơi không có Spring context. */
    public static AiMetrics inMemory() {
        return new AiMetrics(new SimpleMeterRegistry());
    }

    public MeterRegistry registry() {
        return registry;
    }

    public void recordCall(String operation, long durationNanos, boolean success) {
        Timer.builder(CALL)
                .description("Latency of AI calls including retries")
                .tag("operation", operation)
                .tag("outcome", success ? "success" : "failure")
                .register(registry)
                .record(durationNanos, TimeUnit.NANOSECONDS);
    }

    public void recordRetry(String operation) {
        Counter.builder(RETRIES)
                .description("Retries of AI calls after transient errors")
                .tag("operation", operation)
                .register(registry)
                .increment();
    }

    public void recordTokens(String operation, Integer inputTokens, Integer outputTokens) {
        if (inputTokens != null && inputTokens > 0) {
            tokens(operation, "input").increment(inputTokens);
        }
        if (outputTokens != null && outputTokens > 0) {
            tokens(operation, "output").increment(outputTokens);
        }
    }

    public void recordEmbeddingQuery(boolean cacheHit) {
        Counter.builder(EMBEDDING_QUERY)
                .description("Query embeddings served from cache (hit) or computed by the API (miss)")
                .tag("result", cacheHit ? "hit" : "miss")
                .register(registry)
                .increment();
    }

    private Counter tokens(String operation, String type) {
        return Counter.builder(TOKENS)
                .description("Tokens reported by the AI provider")
                .tag("operation", operation)
                .tag("type", type)
                .register(registry);
    }
}
