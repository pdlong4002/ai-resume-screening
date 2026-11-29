package com.screenly.auth.service;

import com.screenly.auth.entity.PasswordResetToken;
import com.screenly.auth.entity.User;
import com.screenly.auth.repository.PasswordResetTokenRepository;
import com.screenly.auth.repository.RefreshTokenRepository;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.concurrent.Executor;

/**
 * N7a (G86): quên mật khẩu. Luôn trả lời giống nhau dù email có tài khoản hay không (không lộ ai đã đăng ký);
 * email gửi ở luồng nền nên thời gian trả lời cũng không lộ. Token ngẫu nhiên 256 bit, chỉ lưu SHA-256.
 */
@Slf4j
@Service
public class PasswordResetService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final TransactionTemplate tx;
    private final Executor taskExecutor;
    private final String mailUsername;
    private final String frontendUrl;
    private final long tokenMinutes;

    public PasswordResetService(UserRepository userRepository, PasswordResetTokenRepository tokenRepository,
                                RefreshTokenRepository refreshTokenRepository, PasswordEncoder passwordEncoder,
                                JwtService jwtService, ObjectProvider<JavaMailSender> mailSender,
                                PlatformTransactionManager transactionManager,
                                @Qualifier("taskExecutor") Executor taskExecutor,
                                @Value("${spring.mail.username:}") String mailUsername,
                                @Value("${screenly.auth.frontend-url:http://localhost:5173}") String frontendUrl,
                                @Value("${screenly.auth.reset-token-minutes:30}") long tokenMinutes) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mailSender = mailSender;
        this.tx = new TransactionTemplate(transactionManager);
        this.taskExecutor = taskExecutor;
        this.mailUsername = mailUsername;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.tokenMinutes = tokenMinutes;
    }

    /** Có cấu hình SMTP (MAIL_USERNAME) hay chưa. */
    public boolean enabled() {
        return StringUtils.hasText(mailUsername) && mailSender.getIfAvailable() != null;
    }

    public void requestReset(String rawEmail) {
        if (!enabled()) {
            throw new AppException(ErrorCode.FEATURE_DISABLED, "Máy chủ chưa cấu hình gửi email nên chưa dùng được quên mật khẩu.");
        }
        String email = rawEmail.trim().toLowerCase();
        String token = tx.execute(status -> userRepository.findByEmail(email).map(this::issueToken).orElse(null));
        if (token == null) {
            return; // không có tài khoản: trả lời như thường
        }
        taskExecutor.execute(() -> send(email, token));
    }

    private String issueToken(User user) {
        // Link cũ chưa dùng hết hiệu lực khi xin link mới
        Instant now = Instant.now();
        tokenRepository.findByUserIdAndUsedAtIsNull(user.getId()).forEach(t -> t.setUsedAt(now));
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokenRepository.save(PasswordResetToken.builder()
                .userId(user.getId())
                .tokenHash(jwtService.hashToken(token))
                .expiresAt(now.plus(tokenMinutes, ChronoUnit.MINUTES))
                .build());
        return token;
    }

    private void send(String email, String token) {
        String link = frontendUrl + "/reset-password?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailUsername);
        message.setTo(email);
        message.setSubject("Screenly: đặt lại mật khẩu / Reset your password");
        message.setText("""
                Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu Screenly. Mở link sau trong %d phút để đặt mật khẩu mới:
                %s

                Nếu không phải bạn, hãy bỏ qua email này; mật khẩu hiện tại vẫn giữ nguyên.

                Someone asked to reset your Screenly password. Open the link above within %d minutes to choose a new one.
                If it was not you, ignore this email.
                """.formatted(tokenMinutes, link, tokenMinutes));
        try {
            mailSender.getObject().send(message);
        } catch (Exception e) {
            // Không log địa chỉ email / token
            log.warn("Failed to send password reset email: {}", e.getMessage());
        }
    }

    public void resetPassword(String token, String newPassword) {
        tx.executeWithoutResult(status -> {
            Instant now = Instant.now();
            PasswordResetToken stored = tokenRepository.findByTokenHash(jwtService.hashToken(token))
                    .filter(t -> t.isUsable(now))
                    .orElseThrow(() -> new AppException(ErrorCode.RESET_TOKEN_INVALID));
            User user = userRepository.findById(stored.getUserId())
                    .orElseThrow(() -> new AppException(ErrorCode.RESET_TOKEN_INVALID));
            user.setPasswordHash(passwordEncoder.encode(newPassword));
            userRepository.save(user);
            stored.setUsedAt(now);
            tokenRepository.save(stored);
            // Đăng xuất mọi phiên cũ (ai đó có thể đang giữ phiên)
            refreshTokenRepository.revokeAllByUser(user);
            log.info("Password reset for user ID: {}", user.getId());
        });
    }
}
