package com.screenly.ai.client;

import org.springframework.core.io.Resource;
import org.springframework.util.MimeType;

public interface LlmClient {
    String generate(String systemPrompt, String userContent);

    /** Bóc tách dữ liệu có cấu trúc (CV, JD): dùng temperature của bước extraction (mặc định 0, A3). */
    <T> T extractJson(String systemPrompt, String userContent, Class<T> responseType);

    /**
     * Như {@link #extractJson} nhưng dùng temperature của bước explanation (mặc định 0.3, A3) để lời văn tự nhiên hơn.
     * Mọi dữ kiện và con số vẫn do engine cung cấp trong prompt; guardrail phía service giữ nguyên.
     */
    <T> T explainJson(String systemPrompt, String userContent, Class<T> responseType);

    /**
     * A8b (G45): đưa thẳng file (PDF scan) cho model đọc và trả về văn bản thuần. Temperature của bước extraction.
     * Chỉ dùng khi Tika không đọc được chữ; kết quả vẫn qua kiểm tra chất lượng và pipeline bóc tách như text thường.
     */
    String transcribeDocument(String systemPrompt, String instruction, Resource document, MimeType mimeType);
}
