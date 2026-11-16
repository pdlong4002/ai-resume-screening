package com.screenly.auth.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Tạo tài khoản ADMIN từ biến môi trường ADMIN_EMAIL / ADMIN_PASSWORD khi app khởi động (thay cho db/seed/admin.sql, F10).
 * <ul>
 *   <li>Không đặt biến → bỏ qua.</li>
 *   <li>Email đã tồn tại → không sửa gì (không tự đổi mật khẩu hay nâng quyền).</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminAccountInitializer implements ApplicationRunner {

    static final int MIN_PASSWORD_LENGTH = 8;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${screenly.admin.email:}")
    private String adminEmail;

    @Value("${screenly.admin.password:}")
    private String adminPassword;

    @Value("${screenly.admin.full-name:Admin}")
    private String adminFullName;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!StringUtils.hasText(adminEmail) || !StringUtils.hasText(adminPassword)) {
            log.debug("ADMIN_EMAIL / ADMIN_PASSWORD not set. Skipping admin bootstrap.");
            return;
        }
        if (adminPassword.length() < MIN_PASSWORD_LENGTH) {
            log.warn("ADMIN_PASSWORD is shorter than {} characters. Skipping admin bootstrap.", MIN_PASSWORD_LENGTH);
            return;
        }

        String email = adminEmail.trim().toLowerCase();
        userRepository.findByEmail(email).ifPresentOrElse(
                existing -> {
                    if (existing.getRole() != Role.ADMIN) {
                        log.warn("ADMIN_EMAIL belongs to an existing non-admin account (id={}). Not changing it.", existing.getId());
                    } else {
                        log.info("Admin account from ADMIN_EMAIL already exists (id={}).", existing.getId());
                    }
                },
                () -> {
                    User admin = userRepository.save(User.builder()
                            .email(email)
                            .passwordHash(passwordEncoder.encode(adminPassword))
                            .fullName(StringUtils.hasText(adminFullName) ? adminFullName.trim() : "Admin")
                            .role(Role.ADMIN)
                            .build());
                    log.info("Created admin account from ADMIN_EMAIL (id={}).", admin.getId());
                }
        );
    }
}
