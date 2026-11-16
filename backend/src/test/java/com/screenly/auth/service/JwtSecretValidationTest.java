package com.screenly.auth.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtSecretValidationTest {

    private JwtServiceImpl serviceWithSecret(String secret) {
        JwtServiceImpl service = new JwtServiceImpl();
        ReflectionTestUtils.setField(service, "secretKey", secret);
        return service;
    }

    @Test
    void missingSecret_FailsFast() {
        assertThatThrownBy(() -> serviceWithSecret("").validateSecretKey())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET is not configured");
    }

    @Test
    void placeholderSecret_FailsFast() {
        assertThatThrownBy(() -> serviceWithSecret("replace_with_output_of_openssl_rand_base64_32").validateSecretKey())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void shortSecret_FailsFast() {
        // "c2hvcnQ=" = "short" (5 bytes)
        assertThatThrownBy(() -> serviceWithSecret("c2hvcnQ=").validateSecretKey())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("too short");
    }

    @Test
    void strongSecret_Passes() {
        // 32 byte ngẫu nhiên, mã hóa Base64
        String secret = "q6Jx0m3R8yZ1bVwT4nKpLc7sHdFgA2eU9iOoMjNlQrE=";
        assertThatCode(() -> serviceWithSecret(secret).validateSecretKey()).doesNotThrowAnyException();
    }
}
