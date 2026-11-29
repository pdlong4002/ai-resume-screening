package com.screenly.jd.event;

/** N19: hỏi ứng viên có phải chủ CV nhà tuyển dụng tải lên không (module thông báo báo cho ứng viên). */
public record CvLinkRequestedEvent(Long requestId, Long candidateId, Long jdId, String jdTitle, String company) {
}
