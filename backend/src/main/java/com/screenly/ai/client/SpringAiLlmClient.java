package com.screenly.ai.client;

import com.fasterxml.jackson.core.JsonLocation;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.retry.LlmRetryExecutor;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.function.Function;

@Slf4j
@Service
@Primary
public class SpringAiLlmClient implements LlmClient {

    /**
     * Cách ép LLM trả JSON (A4), cấu hình qua {@code screenly.ai.structured-output}:
     * <ul>
     *   <li>{@code prompt} (mặc định): chỉ dẫn format JSON trong prompt, như trước đây.</li>
     *   <li>{@code json_object}: thêm {@code response_format: json_object} (JSON mode của provider).</li>
     *   <li>{@code json_schema}: thêm {@code response_format: json_schema} sinh từ class kết quả.</li>
     * </ul>
     * Chỉ bật json_object / json_schema sau khi đã thử với Gemini thật (G03).
     */
    enum StructuredOutputMode { PROMPT, JSON_OBJECT, JSON_SCHEMA }

    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;
    private final LlmRetryExecutor retryExecutor;
    private final StructuredOutputMode structuredOutputMode;
    private final int jsonRepairAttempts;

    public SpringAiLlmClient(ChatClient.Builder chatClientBuilder,
                             ObjectMapper objectMapper,
                             LlmRetryExecutor retryExecutor,
                             @Value("${screenly.ai.structured-output:prompt}") String structuredOutput,
                             @Value("${screenly.ai.json-repair-attempts:1}") int jsonRepairAttempts) {
        this.chatClient = chatClientBuilder.build();
        this.objectMapper = objectMapper;
        this.retryExecutor = retryExecutor;
        this.structuredOutputMode = StructuredOutputMode.valueOf(structuredOutput.trim().toUpperCase(Locale.ROOT));
        this.jsonRepairAttempts = Math.max(0, jsonRepairAttempts);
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
                log.warn("LLM generate attempt failed: {}", e.getClass().getSimpleName());
                if (e instanceof RuntimeException re) {
                    throw re;
                }
                throw new IllegalStateException("Failed to generate content (" + e.getClass().getSimpleName() + ")", e);
            }
        }, "generate");
    }

    @Override
    public <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType) {
        BeanOutputConverter<T> converter = new BeanOutputConverter<>(responseType);
        String basePrompt = userContent + "\n\n" + converter.getFormat();
        String operation = "extractJson:" + responseType.getSimpleName();

        // Lỗi mạng / 429 / 5xx: retryExecutor lo. JSON sai: extractJsonWithRepair hỏi lại kèm thông báo lỗi.
        return extractJsonWithRepair(basePrompt, responseType,
                userPrompt -> retryExecutor.executeWithRetry(
                        () -> callModel(systemPrompt, userPrompt, converter), operation));
    }

    /**
     * Gọi LLM, parse JSON; nếu parse lỗi thì hỏi lại tối đa {@code jsonRepairAttempts} lần,
     * kèm mô tả lỗi (loại lỗi + vị trí, không kèm nội dung) và output sai trước đó.
     * Package-private để test mà không cần ChatClient thật.
     */
    <T> T extractJsonWithRepair(String basePrompt, Class<T> responseType, Function<String, String> modelCall) {
        String prompt = basePrompt;
        for (int attempt = 0; ; attempt++) {
            String raw = modelCall.apply(prompt);
            try {
                return parse(raw, responseType);
            } catch (JsonParseFailure failure) {
                // Không log nội dung response: nó chứa dữ liệu CV/JD (A2)
                log.warn("LLM returned invalid JSON for {} (attempt {}/{}): {} (responseLength={})",
                        responseType.getSimpleName(), attempt + 1, jsonRepairAttempts + 1,
                        failure.reason(), raw != null ? raw.length() : 0);
                if (attempt >= jsonRepairAttempts) {
                    throw new AppException(ErrorCode.AI_PROCESSING_ERROR,
                            "LLM returned invalid JSON for " + responseType.getSimpleName()
                                    + " after " + (attempt + 1) + " attempt(s): " + failure.reason());
                }
                prompt = basePrompt + buildRepairInstruction(raw, failure.reason());
            }
        }
    }

    private String callModel(String systemPrompt, String userPrompt, BeanOutputConverter<?> converter) {
        ChatClient.ChatClientRequestSpec request = chatClient.prompt()
                .system(systemPrompt)
                .user(userPrompt);
        OpenAiChatOptions.Builder options = structuredOutputOptions(converter);
        if (options != null) {
            request = request.options(options);
        }
        return request.call().content();
    }

    private OpenAiChatOptions.Builder structuredOutputOptions(BeanOutputConverter<?> converter) {
        return switch (structuredOutputMode) {
            case PROMPT -> null;
            case JSON_OBJECT -> OpenAiChatOptions.builder().responseFormat(OpenAiChatModel.ResponseFormat.builder()
                    .type(OpenAiChatModel.ResponseFormat.Type.JSON_OBJECT)
                    .build());
            case JSON_SCHEMA -> OpenAiChatOptions.builder().responseFormat(OpenAiChatModel.ResponseFormat.builder()
                    .type(OpenAiChatModel.ResponseFormat.Type.JSON_SCHEMA)
                    .jsonSchema(converter.getJsonSchema())
                    .build());
        };
    }

    private <T> T parse(String raw, Class<T> responseType) {
        if (raw == null || raw.isBlank()) {
            throw new JsonParseFailure("empty response", null);
        }
        try {
            return objectMapper.readValue(cleanMarkdownJson(raw), responseType);
        } catch (JsonProcessingException e) {
            JsonLocation location = e.getLocation();
            String where = location != null
                    ? " at line " + location.getLineNr() + ", column " + location.getColumnNr()
                    : "";
            // Không dùng e.getMessage(): message của Jackson có thể trích nội dung CV (A2)
            throw new JsonParseFailure(e.getClass().getSimpleName() + where, e);
        }
    }

    private static String buildRepairInstruction(String previousOutput, String reason) {
        return """


                YOUR PREVIOUS REPLY WAS REJECTED: it could not be parsed as JSON matching the required schema (%s).
                Your previous reply is between the markers below. Fix it and reply again with ONLY one valid JSON
                object that follows the schema above: no markdown, no explanations, no extra text.
                <<<PREVIOUS_REPLY_START>>>
                %s
                <<<PREVIOUS_REPLY_END>>>
                """.formatted(reason, previousOutput == null ? "" : previousOutput);
    }

    static String cleanMarkdownJson(String raw) {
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

    /** Lỗi parse JSON từ LLM; {@code reason} chỉ gồm loại lỗi + vị trí, không chứa nội dung. */
    private static final class JsonParseFailure extends RuntimeException {
        private final String reason;

        JsonParseFailure(String reason, Throwable cause) {
            super(reason, cause);
            this.reason = reason;
        }

        String reason() {
            return reason;
        }
    }
}
