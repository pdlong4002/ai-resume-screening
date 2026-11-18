package com.screenly.auth.service;

import com.screenly.auth.entity.User;
import org.springframework.util.StringUtils;

/**
 * URL ảnh đại diện trả trong DTO (N14a, G95). Có tham số {@code v} theo file đang lưu để trình duyệt tải ảnh mới
 * khi người dùng đổi ảnh. URL chỉ là đường dẫn; quyền xem vẫn kiểm tra ở {@code GET /api/users/{id}/avatar}.
 */
public final class AvatarUrls {

    private AvatarUrls() {
    }

    /** URL ảnh của chính người dùng (hồ sơ của mình), hoặc null nếu chưa có ảnh. */
    public static String of(User user) {
        if (user == null || !StringUtils.hasText(user.getAvatarKey())) {
            return null;
        }
        String key = user.getAvatarKey();
        return "/api/users/" + user.getId() + "/avatar?v=" + key.substring(0, Math.min(8, key.length()));
    }

    /** URL ảnh ứng viên cho nhà tuyển dụng: chỉ khi ứng viên cho xem và không ẩn danh. */
    public static String forRecruiter(User candidate, boolean blinded) {
        if (blinded || candidate == null || !Boolean.TRUE.equals(candidate.getAvatarVisibleToRecruiters())) {
            return null;
        }
        return of(candidate);
    }
}
