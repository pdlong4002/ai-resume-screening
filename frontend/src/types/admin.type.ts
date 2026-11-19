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
  | 'MATCH_SKILLS_CLAIMED';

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
