package com.screenly.auth.dto.request;

import com.screenly.auth.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** N7c: ID token Google Identity Services trả về; role chỉ dùng khi tạo tài khoản mới (mặc định CANDIDATE). */
public record GoogleLoginRequest(@NotBlank @Size(max = 4096) String idToken, Role role) {
}
