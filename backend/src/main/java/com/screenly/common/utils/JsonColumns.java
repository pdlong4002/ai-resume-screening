package com.screenly.common.utils;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Đọc giá trị từ cột kiểu JSON. MySQL trả về JSON thô ({@code {...}}), còn một số driver (H2 dùng trong test)
 * trả về JSON đã bị bọc thành chuỗi ({@code "{\"a\":1}"}). Helper này xử lý được cả hai.
 */
public final class JsonColumns {

    private JsonColumns() {
    }

    public static <T> T read(ObjectMapper objectMapper, String raw, Class<T> type) throws JsonProcessingException {
        return objectMapper.readValue(unwrap(objectMapper, raw), type);
    }

    public static <T> T read(ObjectMapper objectMapper, String raw, JavaType type) throws JsonProcessingException {
        return objectMapper.readValue(unwrap(objectMapper, raw), type);
    }

    private static String unwrap(ObjectMapper objectMapper, String raw) throws JsonProcessingException {
        String json = raw.trim();
        if (json.startsWith("\"") && json.endsWith("\"")) {
            json = objectMapper.readValue(json, String.class);
        }
        return json;
    }
}
