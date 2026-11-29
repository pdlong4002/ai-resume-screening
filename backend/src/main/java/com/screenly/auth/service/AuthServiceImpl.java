package com.screenly.auth.service;

import com.screenly.auth.dto.request.ChangePasswordRequest;
import com.screenly.auth.dto.request.GoogleLoginRequest;
import com.screenly.auth.service.GoogleTokenVerifier.GoogleIdentity;
import com.screenly.auth.dto.request.LoginRequest;
import com.screenly.auth.dto.request.RefreshTokenRequest;
import com.screenly.auth.dto.request.RegisterRequest;
import com.screenly.auth.dto.request.UpdateProfileRequest;
import com.screenly.auth.dto.response.AuthResponse;
import com.screenly.auth.dto.response.UserResponse;
import com.screenly.auth.entity.RefreshToken;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.mapper.UserMapper;
import com.screenly.auth.repository.RefreshTokenRepository;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUserImpl;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final UserMapper userMapper;
    private final FindAuthenticatedUserImpl securityUtils;
    private final GoogleTokenVerifier googleTokenVerifier;

    @Value("${screenly.jwt.refresh-expiration-ms:604800000}")
    private long refreshTokenDurationMs;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }

        // Mặc định là CANDIDATE nếu không chỉ định. Cấm tuyệt đối tự đăng ký ADMIN.
        Role role = request.getRole() != null ? request.getRole() : Role.CANDIDATE;
        if (role == Role.ADMIN) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Self-registration with ADMIN role is not permitted");
        }

        User user = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .role(role)
                .build();

        user = userRepository.save(user);
        return createAuthResponse(user);
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.getPassword())
            );
        } catch (AuthenticationException e) {
            throw new AppException(ErrorCode.INVALID_CREDENTIALS);
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        return createAuthResponse(user);
    }

    /**
     * N7c: tài khoản đã liên kết Google → đăng nhập; email (Google đã xác minh) trùng tài khoản có sẵn → liên kết rồi
     * đăng nhập; chưa có → tạo tài khoản (CANDIDATE hoặc RECRUITER, không bao giờ ADMIN) với mật khẩu ngẫu nhiên
     * (đặt mật khẩu sau bằng "Quên mật khẩu").
     */
    @Override
    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        GoogleIdentity google = googleTokenVerifier.verify(request.idToken());
        Role role = request.role() != null ? request.role() : Role.CANDIDATE;
        if (role == Role.ADMIN) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Self-registration with ADMIN role is not permitted");
        }
        User user = userRepository.findByGoogleSub(google.subject())
                .or(() -> userRepository.findByEmail(google.email()).map(existing -> {
                    existing.setGoogleSub(google.subject());
                    return userRepository.save(existing);
                }))
                .orElseGet(() -> userRepository.save(User.builder()
                        .email(google.email())
                        .googleSub(google.subject())
                        .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                        .fullName(google.name() != null && !google.name().isBlank()
                                ? google.name().trim() : google.email().substring(0, google.email().indexOf('@')))
                        .role(role)
                        .build()));
        log.info("Google sign-in for user ID: {}", user.getId());
        return createAuthResponse(user);
    }

    @Override
    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String tokenHash = jwtService.hashToken(request.getRefreshToken());
        RefreshToken storedToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new AppException(ErrorCode.TOKEN_INVALID));

        if (!storedToken.isValid()) {
            if (storedToken.isExpired()) {
                throw new AppException(ErrorCode.TOKEN_EXPIRED);
            }
            throw new AppException(ErrorCode.TOKEN_INVALID);
        }

        // Token Rotation: thu hồi refresh token cũ
        storedToken.setRevoked(true);
        refreshTokenRepository.save(storedToken);

        User user = storedToken.getUser();
        return createAuthResponse(user);
    }

    @Override
    @Transactional
    public void logout(RefreshTokenRequest request) {
        if (request != null && request.getRefreshToken() != null && !request.getRefreshToken().isBlank()) {
            String tokenHash = jwtService.hashToken(request.getRefreshToken());
            refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(token -> {
                token.setRevoked(true);
                refreshTokenRepository.save(token);
            });
        }

        String currentEmail = FindAuthenticatedUserImpl.getCurrentUserEmail();
        if (currentEmail != null) {
            userRepository.findByEmail(currentEmail).ifPresent(refreshTokenRepository::revokeAllByUser);
        }
    }

    @Override
    public UserResponse getMe() {
        User currentUser = securityUtils.getAuthenticatedUser();
        return userMapper.toUserResponse(currentUser);
    }

    @Override
    @Transactional
    public UserResponse updateProfile(UpdateProfileRequest request) {
        User currentUser = securityUtils.getAuthenticatedUser();
        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            currentUser.setFullName(request.getFullName().trim());
        }
        currentUser.setPhoneNumber(request.getPhoneNumber() != null ? request.getPhoneNumber().trim() : null);
        currentUser.setTitle(request.getTitle() != null ? request.getTitle().trim() : null);
        currentUser.setCompany(request.getCompany() != null ? request.getCompany().trim() : null);
        currentUser.setBio(request.getBio() != null ? request.getBio().trim() : null);
        if (request.getAvatarVisibleToRecruiters() != null) {
            currentUser.setAvatarVisibleToRecruiters(request.getAvatarVisibleToRecruiters());
        }

        User savedUser = userRepository.save(currentUser);
        log.info("Profile updated successfully for user ID: {}", savedUser.getId());
        return userMapper.toUserResponse(savedUser);
    }

    @Override
    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!passwordEncoder.matches(request.getCurrentPassword(), currentUser.getPasswordHash())) {
            throw new AppException(ErrorCode.INCORRECT_PASSWORD);
        }

        currentUser.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(currentUser);
        log.info("Password changed successfully for user ID: {}", currentUser.getId());
    }

    private AuthResponse createAuthResponse(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefreshToken = jwtService.generateRefreshToken(user);
        String tokenHash = jwtService.hashToken(rawRefreshToken);

        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(Instant.now().plusMillis(refreshTokenDurationMs))
                .revoked(false)
                .build();

        refreshTokenRepository.save(refreshToken);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(rawRefreshToken)
                .tokenType("Bearer")
                .user(userMapper.toUserResponse(user))
                .build();
    }
}
