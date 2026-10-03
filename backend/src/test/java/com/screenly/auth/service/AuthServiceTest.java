package com.screenly.auth.service;

import com.screenly.auth.dto.request.LoginRequest;
import com.screenly.auth.dto.response.AuthResponse;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        if (!userRepository.existsByEmail("longphamk2@gmail.com")) {
            userRepository.save(User.builder()
                    .email("longphamk2@gmail.com")
                    .passwordHash(passwordEncoder.encode("123456"))
                    .fullName("Admin")
                    .role(Role.ADMIN)
                    .build());
        }
    }

    @Test
    void testLoginSuccess() {
        AuthResponse response = authService.login(new LoginRequest("longphamk2@gmail.com", "123456"));
        assertNotNull(response);
        assertNotNull(response.getAccessToken());
        System.out.println("Token: " + response.getAccessToken());
    }
}
