package com.screenly.jd.event;

/** N18d: recruiter gửi offer cho ứng viên có tài khoản (module thông báo báo cho ứng viên). */
public record OfferSentEvent(Long applicationId, Long offerId, Long candidateId, Long jdId, String jdTitle) {
}
