package com.screenly.ai.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.util.MimeType;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Setter
public class FakeLlmClient implements LlmClient {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private String defaultTextResponse = "This is a fake LLM response for testing.";
    /** A8b: text trả về khi chép lại PDF scan; null = model không đọc được gì. */
    private String transcriptionResponse;
    private final Map<Class<?>, Object> fixedResponses = new HashMap<>();

    public <T> void setFixedResponse(Class<T> clazz, T response) {
        fixedResponses.put(clazz, response);
    }

    @Override
    public String generate(String systemPrompt, String userContent) {
        log.info("[FakeLlmClient] generate called");
        return defaultTextResponse;
    }

    @Override
    public String transcribeDocument(String systemPrompt, String instruction, Resource document, MimeType mimeType) {
        log.info("[FakeLlmClient] transcribeDocument called for {}", mimeType);
        return transcriptionResponse;
    }

    @Override
    public <T> T explainJson(String systemPrompt, String userContent, Class<T> responseType) {
        return extractJson(systemPrompt, userContent, responseType);
    }

    @Override
    @SuppressWarnings("unchecked")
    public <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType) {
        log.info("[FakeLlmClient] extractJson called for type: {}", responseType.getSimpleName());
        if (fixedResponses.containsKey(responseType)) {
            return (T) fixedResponses.get(responseType);
        }
        try {
            // Instantiate with default constructor if available
            return responseType.getDeclaredConstructor().newInstance();
        } catch (Exception e) {
            log.warn("Cannot instantiate empty instance of {}, returning null", responseType);
            return null;
        }
    }
}
