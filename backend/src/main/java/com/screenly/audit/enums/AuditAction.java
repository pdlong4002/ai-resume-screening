package com.screenly.audit.enums;

/** Các hành động quan trọng được ghi audit log (F7, G36/G37). */
public enum AuditAction {
    RESUME_UPLOADED,
    RESUME_DELETED,
    SCREENING_BATCH_UPLOADED,
    SCREENING_DECISION_CHANGED,
    SCREENING_EXPORTED,
    SCREENING_DELETED,
    SCREENING_BLIND_MODE_CHANGED,
    VECTOR_REINDEX_STARTED,
    JD_STATUS_CHANGED,
    JD_DELETED,
    MATCH_DELETED,
    MATCH_SKILLS_CLAIMED,
    /** N5a: recruiter đổi trạng thái hồ sơ ứng tuyển */
    APPLICATION_STATUS_CHANGED,
    /** N18b: recruiter thêm thẻ vào pipeline (từ Kho ứng viên / phiên lọc) */
    PIPELINE_CARDS_ADDED,
    /** N18c: đưa người từ phiên ẩn danh sang pipeline (danh tính hiện ra) */
    SCREENING_IDENTITY_REVEALED,
    /** N18d: offer */
    OFFER_SENT,
    OFFER_WITHDRAWN,
    OFFER_ACCEPTED,
    OFFER_DECLINED,
    /** N6: ADMIN quản lý từ điển skill */
    SKILL_MERGED,
    SKILL_DELETED
}
