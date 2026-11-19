package com.screenly.jd.enums;

/**
 * Trạng thái hồ sơ ứng tuyển. N5a (G83): thêm INTERVIEW và OFFER (V11). N18a (G103): thêm HIRED (V13).
 * Thứ tự khai báo = thứ tự trong pipeline; REJECTED có thể đặt ở bất kỳ bước nào.
 */
public enum JobApplicationStatus {
    APPLIED,
    REVIEWING,
    SHORTLISTED,
    INTERVIEW,
    OFFER,
    HIRED,
    REJECTED
}
