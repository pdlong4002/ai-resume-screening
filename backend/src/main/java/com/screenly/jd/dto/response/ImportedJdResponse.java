package com.screenly.jd.dto.response;

/** N21: nội dung lấy từ link tin tuyển dụng (chưa lưu, người dùng xem lại rồi mới so khớp). title có thể null. */
public record ImportedJdResponse(String title, String text, String url) {
}
