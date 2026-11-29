package com.screenly.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** N7a: xin link đặt lại mật khẩu. */
public record ForgotPasswordRequest(@NotBlank @Email @Size(max = 255) String email) {
}
