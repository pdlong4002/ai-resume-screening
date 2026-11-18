package com.screenly.auth.service;

import com.screenly.auth.dto.response.UserResponse;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

/** Ảnh đại diện (N14a, G95). */
public interface AvatarService {

    /** Tải ảnh mới cho người dùng hiện tại (thay ảnh cũ). */
    UserResponse upload(MultipartFile file);

    /** Xóa ảnh của người dùng hiện tại. */
    UserResponse remove();

    /**
     * Ảnh của một người dùng nếu người đang đăng nhập được xem: chính mình, ADMIN, hoặc recruiter khi ứng viên cho xem
     * và hai bên có quan hệ thật (ứng tuyển vào JD của recruiter / CV trong phiên không ẩn danh của recruiter).
     */
    AvatarFile load(Long userId);

    record AvatarFile(Resource resource, String contentType) {
    }
}
