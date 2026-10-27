package com.screenly.ai.retry;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "screenly.ai.retry")
public class LlmRetryProperties {

    /**
     * Số lần thử tối đa khi gặp lỗi tạm thời (bao gồm lần gọi đầu tiên).
     */
    private int maxAttempts = 3;

    /**
     * Thời gian chờ ban đầu trước lần retry đầu tiên (ms).
     */
    private long initialDelayMs = 1000;

    /**
     * Hệ số nhân exponential backoff cho các lần retry tiếp theo.
     */
    private double multiplier = 2.0;

    /**
     * Thời gian chờ tối đa giữa các lần retry (ms).
     */
    private long maxDelayMs = 8000;

    /**
     * Có áp dụng jitter ngẫu nhiên (+/- 20%) để tránh hiệu ứng thundering herd hay không.
     */
    private boolean jitter = true;
}
