package com.screenly.auth.service;

import com.screenly.auth.dto.request.GoogleLoginRequest;
import com.screenly.auth.dto.response.AuthResponse;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.PasswordResetTokenRepository;
import com.screenly.auth.repository.RefreshTokenRepository;
import com.screenly.auth.repository.UserRepository;
import com.screenly.auth.service.GoogleTokenVerifier.GoogleIdentity;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Instant;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** N7a (G86) quên mật khẩu + N7c (G88) đăng nhập Google. */
@SpringBootTest(properties = "spring.mail.username=noreply@screenly.test")
@ActiveProfiles("test")
class PasswordResetAndGoogleLoginTest {

    private static final List<String> EMAILS = List.of("reset_user@example.com", "google_new@example.com", "google_link@example.com");

    @Autowired private PasswordResetService passwordResetService;
    @Autowired private AuthService authService;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordResetTokenRepository tokenRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @MockitoBean private JavaMailSender mailSender;
    @MockitoBean private GoogleTokenVerifier googleTokenVerifier;

    @BeforeEach
    void setUp() {
        clean();
    }

    @AfterEach
    void tearDown() {
        clean();
    }

    @Test
    void resetPassword_TokenFromEmailWorksOnce() {
        User user = userRepository.save(User.builder().email("reset_user@example.com")
                .passwordHash(passwordEncoder.encode("oldpass1")).fullName("Reset").role(Role.CANDIDATE).build());

        passwordResetService.requestReset(" Reset_User@example.com ");

        ArgumentCaptor<SimpleMailMessage> mail = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, timeout(3000)).send(mail.capture());
        assertThat(mail.getValue().getTo()).containsExactly("reset_user@example.com");
        Matcher m = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(mail.getValue().getText());
        assertThat(m.find()).isTrue();
        String token = m.group(1);
        // Chỉ lưu bản băm, không lưu token
        assertThat(tokenRepository.findAll()).singleElement().satisfies(t -> assertThat(t.getTokenHash()).isNotEqualTo(token));

        passwordResetService.resetPassword(token, "newpass1");

        assertThat(passwordEncoder.matches("newpass1", userRepository.findById(user.getId()).orElseThrow().getPasswordHash())).isTrue();
        assertThatThrownBy(() -> passwordResetService.resetPassword(token, "again123"))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode()).isEqualTo(ErrorCode.RESET_TOKEN_INVALID);
    }

    @Test
    void unknownEmail_NoMailNoError_ExpiredTokenRejected() {
        passwordResetService.requestReset("nobody@example.com");
        verify(mailSender, timeout(500).times(0)).send(any(SimpleMailMessage.class));

        User user = userRepository.save(User.builder().email("reset_user@example.com")
                .passwordHash("x").fullName("Reset").role(Role.CANDIDATE).build());
        passwordResetService.requestReset(user.getEmail());
        ArgumentCaptor<SimpleMailMessage> mail = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, timeout(3000)).send(mail.capture());
        Matcher m = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(mail.getValue().getText());
        assertThat(m.find()).isTrue();
        tokenRepository.findAll().forEach(t -> {
            t.setExpiresAt(Instant.now().minusSeconds(60));
            tokenRepository.save(t);
        });

        assertThatThrownBy(() -> passwordResetService.resetPassword(m.group(1), "newpass1")).isInstanceOf(AppException.class);
        assertThatThrownBy(() -> passwordResetService.resetPassword("made-up-token", "newpass1")).isInstanceOf(AppException.class);
    }

    @Test
    void google_CreatesAccount_LinksExistingEmail_NeverAdmin() {
        when(googleTokenVerifier.verify("new-token")).thenReturn(new GoogleIdentity("sub-new", "google_new@example.com", "New Person"));
        AuthResponse created = authService.loginWithGoogle(new GoogleLoginRequest("new-token", Role.RECRUITER));
        assertThat(created.getAccessToken()).isNotBlank();
        User newUser = userRepository.findByEmail("google_new@example.com").orElseThrow();
        assertThat(newUser.getRole()).isEqualTo(Role.RECRUITER);
        assertThat(newUser.getGoogleSub()).isEqualTo("sub-new");
        // Lần sau tìm theo sub, role trong request không đổi tài khoản có sẵn
        authService.loginWithGoogle(new GoogleLoginRequest("new-token", Role.CANDIDATE));
        assertThat(userRepository.findByEmail("google_new@example.com").orElseThrow().getRole()).isEqualTo(Role.RECRUITER);

        User existing = userRepository.save(User.builder().email("google_link@example.com")
                .passwordHash("x").fullName("Existing").role(Role.CANDIDATE).build());
        when(googleTokenVerifier.verify("link-token")).thenReturn(new GoogleIdentity("sub-link", "google_link@example.com", "Existing"));
        authService.loginWithGoogle(new GoogleLoginRequest("link-token", null));
        assertThat(userRepository.findById(existing.getId()).orElseThrow().getGoogleSub()).isEqualTo("sub-link");

        assertThatThrownBy(() -> authService.loginWithGoogle(new GoogleLoginRequest("new-token", Role.ADMIN)))
                .isInstanceOf(AppException.class);
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    private void clean() {
        tokenRepository.deleteAll();
        EMAILS.forEach(email -> userRepository.findByEmail(email).ifPresent(u -> {
            refreshTokenRepository.findAll().stream().filter(t -> t.getUser().getId().equals(u.getId()))
                    .forEach(refreshTokenRepository::delete);
            userRepository.delete(u);
        }));
    }
}
