package com.screenly.ai.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@Primary
public class SpringAiLlmClient implements LlmClient {

    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;
    private final com.screenly.ai.retry.LlmRetryExecutor retryExecutor;

    public SpringAiLlmClient(ChatClient.Builder chatClientBuilder, ObjectMapper objectMapper, com.screenly.ai.retry.LlmRetryExecutor retryExecutor) {
        this.chatClient = chatClientBuilder.build();
        this.objectMapper = objectMapper;
        this.retryExecutor = retryExecutor;
    }

    @Override
    public String generate(String systemPrompt, String userContent) {
        return retryExecutor.executeWithRetry(() -> {
            try {
                return chatClient.prompt()
                        .system(systemPrompt)
                        .user(userContent)
                        .call()
                        .content();
            } catch (Exception e) {
                log.warn("LLM generate attempt failed: {}", e.getMessage());
                if (e instanceof RuntimeException re) {
                    throw re;
                }
                throw new IllegalStateException("Failed to generate content: " + e.getMessage(), e);
            }
        }, "generate");
    }

    @Override
    public <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType) {
        BeanOutputConverter<T> converter = new BeanOutputConverter<>(responseType);
        String fullUserPrompt = userContent + "\n\n" + converter.getFormat();

        return retryExecutor.executeWithRetry(() -> {
            String rawResponse = null;
            try {
                rawResponse = chatClient.prompt()
                        .system(systemPrompt)
                        .user(fullUserPrompt)
                        .call()
                        .content();

                if (rawResponse == null || rawResponse.isBlank()) {
                    throw new IllegalStateException("LLM returned empty response");
                }

                String cleanJson = cleanMarkdownJson(rawResponse);
                return objectMapper.readValue(cleanJson, responseType);
            } catch (Exception e) {
                // Không log nội dung response: nó chứa dữ liệu CV/JD (dữ liệu cá nhân, A2)
                log.warn("LLM extractJson attempt for type {} failed: {} (responseLength={})",
                        responseType.getSimpleName(), e.getClass().getSimpleName(),
                        rawResponse != null ? rawResponse.length() : 0);
                if (e instanceof RuntimeException re) {
                    throw re;
                }
                // Không đưa e.getMessage() vào: lỗi parse của Jackson có thể trích một phần nội dung CV,
                // và message này được lưu vào processing_tasks.error_message (A2)
                throw new IllegalStateException("Failed to parse JSON response from LLM (" + e.getClass().getSimpleName() + ")", e);
            }
        }, "extractJson:" + responseType.getSimpleName());
    }

    private String cleanMarkdownJson(String raw) {
        String clean = raw.trim();
        if (clean.startsWith("```json")) {
            clean = clean.substring(7);
        } else if (clean.startsWith("```")) {
            clean = clean.substring(3);
        }
        if (clean.endsWith("```")) {
            clean = clean.substring(0, clean.length() - 3);
        }
        return clean.trim();
    }
}
