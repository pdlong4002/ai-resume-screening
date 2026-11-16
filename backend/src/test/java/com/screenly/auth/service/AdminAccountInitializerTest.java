package com.screenly.auth.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminAccountInitializerTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AdminAccountInitializer initializer;

    @BeforeEach
    void setUp() {
        initializer = new AdminAccountInitializer(userRepository, passwordEncoder);
        ReflectionTestUtils.setField(initializer, "adminFullName", "Admin");
    }

    private void configure(String email, String password) {
        ReflectionTestUtils.setField(initializer, "adminEmail", email);
        ReflectionTestUtils.setField(initializer, "adminPassword", password);
    }

    @Test
    void run_NoEnvConfigured_DoesNothing() {
        configure("", "");

        initializer.run(null);

        verifyNoInteractions(userRepository, passwordEncoder);
    }

    @Test
    void run_PasswordTooShort_DoesNothing() {
        configure("admin@example.com", "1234567");

        initializer.run(null);

        verifyNoInteractions(userRepository, passwordEncoder);
    }

    @Test
    void run_NewEmail_CreatesAdminWithHashedPassword() {
        configure(" Admin@Example.com ", "strong-password");
        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("strong-password")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        initializer.run(null);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("admin@example.com");
        assertThat(saved.getPasswordHash()).isEqualTo("hashed");
        assertThat(saved.getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void run_ExistingAccount_IsNotModified() {
        configure("user@example.com", "strong-password");
        User existing = User.builder().id(7L).email("user@example.com").role(Role.CANDIDATE).build();
        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(existing));

        initializer.run(null);

        verify(userRepository, never()).save(any());
        verifyNoInteractions(passwordEncoder);
        assertThat(existing.getRole()).isEqualTo(Role.CANDIDATE);
    }
}
