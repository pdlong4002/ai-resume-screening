package com.screenly.jd.dto;

import com.screenly.jd.enums.MessageTemplateKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** N38: mẫu tin nhắn (request tạo / sửa và response; id bỏ qua khi gửi lên). */
public record MessageTemplateDto(
        Long id,
        @NotNull MessageTemplateKind kind,
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 5000) String body
) {
}
