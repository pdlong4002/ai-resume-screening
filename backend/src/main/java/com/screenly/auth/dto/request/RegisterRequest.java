package com.screenly.auth.dto.request;

import com.screenly.auth.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegisterRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @io.swagger.v3.oas.annotations.media.Schema(description = "User email address", example = "user@example.com")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 50, message = "Password must be between 6 and 50 characters")
    @io.swagger.v3.oas.annotations.media.Schema(description = "User password (min 6 characters)", example = "123456")
    private String password;

    @NotBlank(message = "Full name is required")
    @io.swagger.v3.oas.annotations.media.Schema(description = "User full name", example = "Nguyen Van A")
    private String fullName;

    @io.swagger.v3.oas.annotations.media.Schema(
            description = "Account role: CANDIDATE or RECRUITER (Optional, defaults to CANDIDATE if omitted). ADMIN role is not allowed.",
            example = "CANDIDATE",
            allowableValues = {"CANDIDATE", "RECRUITER"}
    )
    private Role role;
}
