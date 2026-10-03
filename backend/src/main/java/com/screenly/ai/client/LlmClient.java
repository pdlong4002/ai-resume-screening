package com.screenly.ai.client;

public interface LlmClient {
    String generate(String systemPrompt, String userContent);
    <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType);
}
