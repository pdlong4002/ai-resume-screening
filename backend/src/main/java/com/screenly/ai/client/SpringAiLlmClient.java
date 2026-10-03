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

    public SpringAiLlmClient(ChatClient.Builder chatClientBuilder, ObjectMapper objectMapper) {
        this.chatClient = chatClientBuilder.build();
        this.objectMapper = objectMapper;
    }

    @Override
    public String generate(String systemPrompt, String userContent) {
        try {
            return chatClient.prompt()
                    .system(systemPrompt)
                    .user(userContent)
                    .call()
                    .content();
        } catch (Exception e) {
            log.error("Failed to generate content with LLM", e);
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Error communicating or processing content with LLM: " + e.getMessage());
        }
    }

    @Override
    public <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType) {
        BeanOutputConverter<T> converter = new BeanOutputConverter<>(responseType);
        String fullUserPrompt = userContent + "\n\n" + converter.getFormat();
        String rawResponse = null;
        try {
            rawResponse = chatClient.prompt()
                    .system(systemPrompt)
                    .user(fullUserPrompt)
                    .call()
                    .content();

            if (rawResponse == null || rawResponse.isBlank()) {
                throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "LLM returned empty response");
            }

            String cleanJson = cleanMarkdownJson(rawResponse);
            return objectMapper.readValue(cleanJson, responseType);
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to extract structured JSON with LLM for type {}: {}. Raw response: {}",
                    responseType.getSimpleName(), e.getMessage(), rawResponse, e);
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Failed to extract structured JSON data from LLM: " + e.getMessage());
        }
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
