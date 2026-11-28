package com.screenly.jd.dto.response;

/**
 * N32: tóm tắt trước khi đóng tin. activeCandidates = thẻ chưa Đã tuyển / Đã loại; pendingOffers = offer đang chờ trả lời;
 * upcomingInterviews = thẻ đang ở Phỏng vấn có lịch trong tương lai.
 */
public record JobClosePreview(int activeCandidates, int pendingOffers, int upcomingInterviews, int hired) {
}
