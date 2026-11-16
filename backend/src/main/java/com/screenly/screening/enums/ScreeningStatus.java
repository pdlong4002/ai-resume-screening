package com.screenly.screening.enums;

public enum ScreeningStatus {
    PENDING,
    /** Tất cả CV đều xử lý và chấm điểm thành công */
    COMPLETED,
    /** Một phần CV bị lỗi (F6) */
    PARTIAL,
    /** Tất cả CV đều lỗi */
    FAILED
}
