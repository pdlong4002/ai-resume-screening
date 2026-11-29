package com.screenly.auth.dto.response;

/** N7: chức năng đăng nhập nào đang bật (client ID Google là thông tin công khai). */
public record AuthOptionsResponse(boolean passwordResetEnabled, String googleClientId) {
}
