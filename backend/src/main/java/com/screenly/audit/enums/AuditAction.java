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
    JD_STATUS_CHANGED,
    JD_DELETED,
    MATCH_DELETED,
    MATCH_SKILLS_CLAIMED
}
