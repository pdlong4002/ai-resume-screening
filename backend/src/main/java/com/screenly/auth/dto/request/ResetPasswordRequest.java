package com.screenly.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** N7a: đặt mật khẩu mới bằng token trong email (cùng luật độ dài với đăng ký). */
public record ResetPasswordRequest(
        @NotBlank @Size(max = 200) String token,
        @NotBlank @Size(min = 6, max = 50, message = "Password must be between 6 and 50 characters") String newPassword
) {
}
