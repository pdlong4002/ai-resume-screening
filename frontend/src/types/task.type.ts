export type TaskStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED';
export type TaskType = 'PARSE_RESUME' | 'PARSE_JD' | 'MATCH_PAIR' | 'SCREENING_BATCH';

export interface TaskResponse {
  id: number;
  type: TaskType;
  refId: number;
  ownerId: number;
  status: TaskStatus;
  attempts: number;
  errorMessage?: string;
  /** Tiến độ batch (null với task đơn lẻ) */
  progressTotal?: number | null;
  progressDone?: number | null;
  progressFailed?: number | null;
  createdAt: string;
  updatedAt: string;
}
