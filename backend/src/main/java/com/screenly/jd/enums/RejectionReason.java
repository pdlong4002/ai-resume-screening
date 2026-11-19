package com.screenly.jd.enums;

/** N18a: lý do một thẻ vào REJECTED. Chỉ recruiter thấy; ứng viên chỉ thấy "chưa được chọn". */
public enum RejectionReason {
    NOT_FIT,
    CANDIDATE_DECLINED,
    WITHDRAWN,
    /** F23: đã tuyển rồi hủy (không đến nhận việc, hủy hợp đồng…) */
    CANCELLED_AFTER_HIRE,
    OTHER
}
