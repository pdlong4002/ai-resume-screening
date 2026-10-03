package com.screenly.common.utils;

import com.screenly.auth.entity.User;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class FindAuthenticatedUserImpl implements FindAuthenticatedUser {

    private final UserRepository userRepository;

    /**
     * Lấy email của người dùng hiện tại từ SecurityContext (DB-less).
     *
     * @return Email của người dùng hoặc null nếu chưa đăng nhập.
     */
    public static String getCurrentUserEmail() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            return null;
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof org.springframework.security.core.userdetails.UserDetails userDetails) {
            return userDetails.getUsername();
        }
        return principal.toString();
    }

    /**
     * Kiểm tra xem request hiện tại đã được xác thực hay chưa.
     */
    public static boolean isAuthenticated() {
        return getCurrentUserEmail() != null;
    }

    /**
     * Lấy thực thể User đầy đủ từ Database cho request hiện tại.
     * Ném AppException(UNAUTHENTICATED) nếu chưa đăng nhập,
     * hoặc AppException(USER_NOT_FOUND) nếu tài khoản không tồn tại.
     *
     * @return Entity User hiện tại.
     */
    @Override
    public User getAuthenticatedUser() {
        String email = getCurrentUserEmail();
        if (email == null) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }
}
