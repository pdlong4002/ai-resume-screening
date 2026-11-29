package com.screenly.auth.controller;

import com.screenly.auth.dto.request.ChangePasswordRequest;
import com.screenly.auth.dto.request.LoginRequest;
import com.screenly.auth.dto.request.RefreshTokenRequest;
import com.screenly.auth.dto.request.RegisterRequest;
import com.screenly.auth.dto.request.UpdateProfileRequest;
import com.screenly.auth.dto.response.AuthResponse;
import com.screenly.auth.dto.response.UserResponse;
import com.screenly.auth.dto.request.ForgotPasswordRequest;
import com.screenly.auth.dto.request.GoogleLoginRequest;
import com.screenly.auth.dto.request.ResetPasswordRequest;
import com.screenly.auth.dto.response.AuthOptionsResponse;
import com.screenly.auth.service.AuthService;
import com.screenly.auth.service.GoogleTokenVerifier;
import com.screenly.auth.service.PasswordResetService;
import com.screenly.common.ratelimit.RateLimit;
import com.screenly.common.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "User authentication and token management APIs")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final GoogleTokenVerifier googleTokenVerifier;

    @PostMapping("/register")
    @Operation(summary = "Register a new user account (CANDIDATE or RECRUITER)")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("User registered successfully", response));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and receive Access & Refresh tokens")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success("Login successful", response));
    }

    @GetMapping("/options")
    @Operation(summary = "N7: chức năng đăng nhập đang bật (quên mật khẩu, client ID Google)")
    public ResponseEntity<ApiResponse<AuthOptionsResponse>> options() {
        return ResponseEntity.ok(ApiResponse.success(new AuthOptionsResponse(
                passwordResetService.enabled(), googleTokenVerifier.enabled() ? googleTokenVerifier.clientId() : null)));
    }

    @RateLimit(limit = 5, durationInSeconds = 900, key = "auth.forgot-password")
    @PostMapping("/forgot-password")
    @Operation(summary = "N7a: gửi link đặt lại mật khẩu (trả lời giống nhau dù email có tài khoản hay không)")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.email());
        return ResponseEntity.ok(ApiResponse.success("Nếu email có tài khoản, link đặt lại mật khẩu đã được gửi.", null));
    }

    @RateLimit(limit = 10, durationInSeconds = 900, key = "auth.reset-password")
    @PostMapping("/reset-password")
    @Operation(summary = "N7a: đặt mật khẩu mới bằng token trong email (dùng một lần; đăng xuất mọi phiên cũ)")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.ok(ApiResponse.success("Đã đặt mật khẩu mới.", null));
    }

    @RateLimit(limit = 20, durationInSeconds = 60, key = "auth.google")
    @PostMapping("/google")
    @Operation(summary = "N7c: đăng nhập / đăng ký bằng Google ID token")
    public ResponseEntity<ApiResponse<AuthResponse>> loginWithGoogle(@Valid @RequestBody GoogleLoginRequest request) {
        return ResponseEntity.ok(ApiResponse.success(authService.loginWithGoogle(request)));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Generate new Access & Refresh tokens using Refresh Token (Token Rotation)")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        AuthResponse response = authService.refreshToken(request);
        return ResponseEntity.ok(ApiResponse.success("Tokens refreshed successfully", response));
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout user and revoke refresh token")
    public ResponseEntity<ApiResponse<Void>> logout(@RequestBody(required = false) RefreshTokenRequest request) {
        authService.logout(request);
        return ResponseEntity.ok(ApiResponse.success("Logged out successfully", null));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user profile")
    public ResponseEntity<ApiResponse<UserResponse>> getMe() {
        UserResponse response = authService.getMe();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update current authenticated user profile")
    public ResponseEntity<ApiResponse<UserResponse>> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        UserResponse response = authService.updateProfile(request);
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", response));
    }

    @PutMapping("/change-password")
    @Operation(summary = "Change password for authenticated user")
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(request);
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully", null));
    }
}
