/** N17: nhật ký hoạt động và reindex cho trang Quản trị. */
export type AuditAction =
  | 'RESUME_UPLOADED'
  | 'RESUME_DELETED'
  | 'SCREENING_BATCH_UPLOADED'
  | 'SCREENING_DECISION_CHANGED'
  | 'SCREENING_EXPORTED'
  | 'SCREENING_DELETED'
  | 'SCREENING_BLIND_MODE_CHANGED'
  | 'VECTOR_REINDEX_STARTED'
  | 'JD_STATUS_CHANGED'
  | 'JD_DELETED'
  | 'MATCH_DELETED'
  | 'MATCH_SKILLS_CLAIMED'
  | 'SKILL_MERGED'
  | 'SKILL_DELETED';

export interface AuditLogResponse {
  id: number;
  actorId?: number | null;
  actorEmail?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: number | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ReindexResponse {
  resumes: number;
  jds: number;
}

/** N6 (G43): skill trong trang quản lý từ điển. */
export interface AdminSkill {
  id: number;
  canonicalName: string;
  category?: string | null;
  /** Hệ thống tự tạo khi gặp tên lạ, chờ duyệt hoặc gộp */
  unmapped: boolean;
  aliases: { id: number; alias: string }[];
  related: { id: number; canonicalName: string }[];
  resumeCount: number;
  jdCount: number;
}
