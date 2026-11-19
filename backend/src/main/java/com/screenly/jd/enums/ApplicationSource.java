package com.screenly.jd.enums;

/**
 * N18a: thẻ pipeline đến từ đâu. Server tự đặt, không nhận từ client.
 * Chỉ APPLICATION có candidate_id (ứng viên tự nộp); nguồn khác để null nên ứng viên không thấy và không nhận thông báo.
 */
public enum ApplicationSource {
    APPLICATION,
    SCREENING,
    TALENT_POOL
}
