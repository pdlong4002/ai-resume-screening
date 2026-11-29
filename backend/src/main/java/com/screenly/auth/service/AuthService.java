package com.screenly.auth.service;

import com.screenly.auth.dto.request.GoogleLoginRequest;
import com.screenly.auth.dto.request.ChangePasswordRequest;
import com.screenly.auth.dto.request.LoginRequest;
import com.screenly.auth.dto.request.RefreshTokenRequest;
import com.screenly.auth.dto.request.RegisterRequest;
import com.screenly.auth.dto.request.UpdateProfileRequest;
import com.screenly.auth.dto.response.AuthResponse;
import com.screenly.auth.dto.response.UserResponse;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    /** N7c: đăng nhập / đăng ký bằng Google ID token. */
    AuthResponse loginWithGoogle(GoogleLoginRequest request);

    AuthResponse refreshToken(RefreshTokenRequest request);

    void logout(RefreshTokenRequest request);

    UserResponse getMe();

    UserResponse updateProfile(UpdateProfileRequest request);

    void changePassword(ChangePasswordRequest request);
}
