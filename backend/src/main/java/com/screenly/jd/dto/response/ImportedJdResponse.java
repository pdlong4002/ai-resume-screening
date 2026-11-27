package com.screenly.jd.dto.response;

/** N21: nội dung lấy từ link tin tuyển dụng (chưa lưu, người dùng xem lại rồi mới so khớp). title có thể null. */
/** cleaned = true khi AI đã lọc chỉ giữ phần tin tuyển dụng (các dòng đều có nguyên văn trong trang). */
public record ImportedJdResponse(String title, String text, String url, boolean cleaned) {
}
