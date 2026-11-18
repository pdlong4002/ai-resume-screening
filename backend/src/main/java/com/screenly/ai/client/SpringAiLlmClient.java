package com.screenly.ai.client;

import com.fasterxml.jackson.core.JsonLocation;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.metrics.AiMetrics;
import com.screenly.ai.retry.LlmRetryExecutor;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.metadata.Usage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeType;

import java.util.Locale;
import java.util.function.Function;

@Slf4j
@Service
@Primary
public class SpringAiLlmClient implements LlmClient {

    /**
     * Cách ép LLM trả JSON (A4), cấu hình qua {@code screenly.ai.structured-output}:
     * <ul>
     *   <li>{@code prompt}: chỉ dẫn format JSON trong prompt, như trước đây.</li>
     *   <li>{@code json_object}: thêm {@code response_format: json_object} (JSON mode của provider).</li>
     *   <li>{@code json_schema} (mặc định từ G03): thêm {@code response_format: json_schema} sinh từ class kết quả.</li>
     * </ul>
     * json_schema đã thử với Gemini 2.5 Flash (G03); json_object không giữ đúng kiểu field nên không dùng.
     */
    enum StructuredOutputMode { PROMPT, JSON_OBJECT, JSON_SCHEMA }

    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;
    private final LlmRetryExecutor retryExecutor;
    private final AiMetrics metrics;
    private final StructuredOutputMode structuredOutputMode;
    private final int jsonRepairAttempts;
    /** A3: temperature cho bước bóc tách CV/JD (0 = ổn định, cùng input ra cùng output). */
    private final double extractionTemperature;
    /** A3: temperature cho bước viết lời giải thích (cho phép lời văn tự nhiên hơn). */
    private final double explanationTemperature;

    public SpringAiLlmClient(ChatClient.Builder chatClientBuilder,
                             ObjectMapper objectMapper,
                             LlmRetryExecutor retryExecutor,
                             AiMetrics metrics,
                             @Value("${screenly.ai.structured-output:json_schema}") String structuredOutput,
                             @Value("${screenly.ai.json-repair-attempts:1}") int jsonRepairAttempts,
                             @Value("${screenly.ai.temperature.extraction:0.0}") double extractionTemperature,
                             @Value("${screenly.ai.temperature.explanation:0.3}") double explanationTemperature) {
        this.chatClient = chatClientBuilder.build();
        this.objectMapper = objectMapper;
        this.retryExecutor = retryExecutor;
        this.metrics = metrics;
        this.structuredOutputMode = StructuredOutputMode.valueOf(structuredOutput.trim().toUpperCase(Locale.ROOT));
        this.jsonRepairAttempts = Math.max(0, jsonRepairAttempts);
        this.extractionTemperature = extractionTemperature;
        this.explanationTemperature = explanationTemperature;
    }

    @Override
    public String generate(String systemPrompt, String userContent) {
        return retryExecutor.executeWithRetry(() -> {
            try {
                return contentAndRecordTokens(chatClient.prompt()
                        .system(systemPrompt)
                        .user(userContent)
                        .call()
                        .chatResponse(), "generate");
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
        return callJson(systemPrompt, userContent, responseType, extractionTemperature, "extractJson:");
    }

    @Override
    public <T> T explainJson(String systemPrompt, String userContent, Class<T> responseType) {
        return callJson(systemPrompt, userContent, responseType, explanationTemperature, "explainJson:");
    }

    /**
     * A8b (G45): Spring AI chuyển {@code Media} PDF thành phần {@code file} (base64) của chat completions
     * trên endpoint OpenAI-compatible của Gemini. Không log nội dung trả về (dữ liệu CV).
     */
    @Override
    public String transcribeDocument(String systemPrompt, String instruction, Resource document, MimeType mimeType) {
        String operation = "transcribeDocument";
        return retryExecutor.executeWithRetry(() -> contentAndRecordTokens(chatClient.prompt()
                .system(systemPrompt)
                .user(u -> u.text(instruction).media(mimeType, document))
                .options(OpenAiChatOptions.builder().temperature(extractionTemperature))
                .call()
                .chatResponse(), operation), operation);
    }

    private <T> T callJson(String systemPrompt, String userContent, Class<T> responseType,
                           double temperature, String operationPrefix) {
        BeanOutputConverter<T> converter = new BeanOutputConverter<>(responseType);
        String basePrompt = userContent + "\n\n" + converter.getFormat();
        String operation = operationPrefix + responseType.getSimpleName();

        // Lỗi mạng / 429 / 5xx: retryExecutor lo. JSON sai: extractJsonWithRepair hỏi lại kèm thông báo lỗi.
        return extractJsonWithRepair(basePrompt, responseType,
                userPrompt -> retryExecutor.executeWithRetry(
                        () -> callModel(systemPrompt, userPrompt, converter, temperature, operation), operation));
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

    private String callModel(String systemPrompt, String userPrompt, BeanOutputConverter<?> converter,
                             double temperature, String operation) {
        return contentAndRecordTokens(chatClient.prompt()
                .system(systemPrompt)
                .user(userPrompt)
                .options(callOptions(converter, temperature))
                .call()
                .chatResponse(), operation);
    }

    /** Lấy text trả về và ghi số token Gemini báo về (A9). Mỗi lần gọi (kể cả lần sửa JSON) đều tốn token. */
    private String contentAndRecordTokens(ChatResponse response, String operation) {
        if (response == null) {
            return null;
        }
        if (response.getMetadata() != null && response.getMetadata().getUsage() != null) {
            Usage usage = response.getMetadata().getUsage();
            metrics.recordTokens(operation, usage.getPromptTokens(), usage.getCompletionTokens());
        }
        Generation result = response.getResult();
        return result != null && result.getOutput() != null ? result.getOutput().getText() : null;
    }

    /** Option theo từng lời gọi: temperature (A3) + cách ép JSON (A4). Model lấy từ cấu hình mặc định. */
    private OpenAiChatOptions.Builder callOptions(BeanOutputConverter<?> converter, double temperature) {
        OpenAiChatOptions.Builder options = OpenAiChatOptions.builder().temperature(temperature);
        return switch (structuredOutputMode) {
            case PROMPT -> options;
            case JSON_OBJECT -> options.responseFormat(OpenAiChatModel.ResponseFormat.builder()
                    .type(OpenAiChatModel.ResponseFormat.Type.JSON_OBJECT)
                    .build());
            case JSON_SCHEMA -> options.responseFormat(OpenAiChatModel.ResponseFormat.builder()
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
