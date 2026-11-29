package com.screenly.auth.service;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.util.Set;

/**
 * N7c (G88): kiểm tra Google ID token (chữ ký theo JWK của Google, iss, aud = client ID của mình, hạn dùng).
 * GOOGLE_CLIENT_ID trống thì tắt.
 */
@Component
public class GoogleTokenVerifier {

    private static final String JWK_SET_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    /** Danh tính đã kiểm tra; email đã được Google xác minh và viết thường. */
    public record GoogleIdentity(String subject, String email, String name) {
    }

    private final String clientId;
    private volatile JwtDecoder decoder;

    public GoogleTokenVerifier(@Value("${screenly.auth.google-client-id:}") String clientId) {
        this.clientId = clientId == null ? "" : clientId.trim();
    }

    public boolean enabled() {
        return StringUtils.hasText(clientId);
    }

    public String clientId() {
        return clientId;
    }

    public GoogleIdentity verify(String idToken) {
        if (!enabled()) {
            throw new AppException(ErrorCode.FEATURE_DISABLED, "Máy chủ chưa cấu hình đăng nhập Google.");
        }
        Jwt jwt;
        try {
            jwt = decoder().decode(idToken);
        } catch (JwtException e) {
            throw new AppException(ErrorCode.TOKEN_INVALID, "Không xác minh được tài khoản Google.");
        }
        String email = jwt.getClaimAsString("email");
        if (!Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified")) || !StringUtils.hasText(email)) {
            throw new AppException(ErrorCode.TOKEN_INVALID, "Email Google chưa được xác minh.");
        }
        return new GoogleIdentity(jwt.getSubject(), email.trim().toLowerCase(), jwt.getClaimAsString("name"));
    }

    private JwtDecoder decoder() {
        if (decoder == null) {
            NimbusJwtDecoder built = NimbusJwtDecoder.withJwkSetUri(JWK_SET_URI).build();
            built.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                    JwtValidators.createDefault(),
                    new JwtClaimValidator<String>(JwtClaimNames.ISS, ISSUERS::contains),
                    new JwtClaimValidator<Collection<String>>(JwtClaimNames.AUD, aud -> aud != null && aud.contains(clientId))));
            decoder = built;
        }
        return decoder;
    }
}
