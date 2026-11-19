package com.screenly.jd.event;

/** N18d: ứng viên nhận / từ chối offer (module thông báo báo cho recruiter chủ tin). */
public record OfferRespondedEvent(Long applicationId, Long offerId, Long recruiterId, Long jdId, String jdTitle,
                                  String candidateName, boolean accepted) {
}
