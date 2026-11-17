package com.screenly.ai.client;

public interface LlmClient {
    String generate(String systemPrompt, String userContent);

    /** Bóc tách dữ liệu có cấu trúc (CV, JD): dùng temperature của bước extraction (mặc định 0, A3). */
    <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType);

    /**
     * Như {@link #extractJson} nhưng dùng temperature của bước explanation (mặc định 0.3, A3) để lời văn tự nhiên hơn.
     * Mọi dữ kiện và con số vẫn do engine cung cấp trong prompt; guardrail phía service giữ nguyên.
     */
    <T> T explainJson(String systemPrompt, String userContent, Class<T> responseType);
}
