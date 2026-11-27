package com.screenly.jd.service;

import com.screenly.jd.dto.response.ImportedJdResponse;

/** N21: lấy nội dung một tin tuyển dụng từ link để người dùng xem lại rồi so khớp. Không lưu gì. */
public interface JdUrlImportService {

    /**
     * Tải trang (chỉ http/https công khai, chặn địa chỉ nội bộ, giới hạn thời gian / dung lượng / chuyển hướng) và lấy
     * phần chữ. Trang chặn truy cập, cần đăng nhập hoặc quá ít chữ thì ném INVALID_INPUT kèm lời nhắn tự copy.
     */
    ImportedJdResponse fetch(String url);
}
