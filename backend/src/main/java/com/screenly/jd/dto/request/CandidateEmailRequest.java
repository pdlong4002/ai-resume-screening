package com.screenly.jd.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** N40: email gửi cho ứng viên của thẻ (người nhận sửa được: email AI đọc trong CV có thể sai). */
public record CandidateEmailRequest(
        @NotBlank @Email @Size(max = 255) String to,
        @NotBlank @Size(max = 200) String subject,
        @NotBlank @Size(max = 5000) String body
) {
}
