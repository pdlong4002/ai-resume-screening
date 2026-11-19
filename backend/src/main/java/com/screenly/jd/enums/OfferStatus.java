package com.screenly.jd.enums;

/** N18d: trạng thái một offer. EXPIRED chỉ được ghi khi recruiter gửi offer mới thay cho offer đã quá hạn. */
public enum OfferStatus {
    SENT,
    ACCEPTED,
    DECLINED,
    WITHDRAWN,
    EXPIRED
}
