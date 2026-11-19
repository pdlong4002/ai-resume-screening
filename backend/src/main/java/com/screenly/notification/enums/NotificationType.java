package com.screenly.notification.enums;

/** Loại thông báo in-app (N5b, N18d). Frontend dựng câu theo loại + metadata. */
public enum NotificationType {
    /** Cho ứng viên. metadata: jdId, jdTitle, from, to; refId = id hồ sơ ứng tuyển */
    APPLICATION_STATUS_CHANGED,
    /** Cho ứng viên. metadata: jdId, jdTitle, offerId; refId = id hồ sơ ứng tuyển */
    OFFER_SENT,
    /** Cho ứng viên (F25): recruiter đưa CV của họ vào tuyển dụng. metadata: jdId, jdTitle; refId = id hồ sơ ứng tuyển */
    APPLICATION_INVITED,
    /** Cho recruiter chủ tin. metadata: jdId, jdTitle, offerId, candidateName, accepted; refId = id hồ sơ ứng tuyển */
    OFFER_RESPONDED
}
