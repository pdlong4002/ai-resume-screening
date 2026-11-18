import type { ScoreBreakdown, PartialMatch, SkillEvidenceView } from './match.type';
import type { ResumeStatus, ResumeStructuredData } from './resume.type';

/** PARTIAL = có CV lỗi, FAILED = tất cả CV lỗi (G29) */
export type ScreeningStatus = 'PENDING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';

export type ScreeningDecision = 'PENDING' | 'SHORTLISTED' | 'REJECTED';

export interface ScreeningResponse {
  id: number;
  recruiterId: number;
  jdId: number;
  jdTitle: string;
  name: string;
  status: ScreeningStatus;
  /** N11: sàng lọc ẩn danh đang bật */
  blindMode: boolean;
  totalResumes: number;
  shortlistedCount: number;
  rejectedCount: number;
  pendingCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface MatchBreakdownData {
  scoreBreakdown?: ScoreBreakdown;
  matched?: string[];
  partial?: PartialMatch[];
  missing?: string[];
  weightsUsed?: Record<string, number>;
  /** Bằng chứng từ CV cho từng skill khớp (N9) */
  evidence?: Record<string, SkillEvidenceView>;
}

export interface ScreeningItemResponse {
  id: number;
  screeningId: number;
  resumeId: number;
  originalFilename?: string;
  candidateName?: string;
  candidateEmail?: string;
  /** N14: chỉ có khi ứng viên cho xem ảnh và phiên không ẩn danh */
  candidateAvatarUrl?: string | null;
  resumeStatus?: ResumeStatus;
  parsedData?: ResumeStructuredData;
  rawText?: string;
  /** N11: true khi tên, email, tên file, tên trường, text CV đã bị che */
  blinded?: boolean;

  // Match analysis info
  matchId?: number;
  score?: number | null;
  breakdown?: MatchBreakdownData;
  matchedSkills?: string[];
  missingSkills?: string[];
  partialSkills?: PartialMatch[];
  summary?: string;

  // Recruiter actions
  decision: ScreeningDecision;
  note?: string;
  decidedAt?: string;
  createdAt: string;
}

export interface BatchResumeItemDto {
  resumeId?: number;
  originalFilename: string;
  status: ResumeStatus;
  errorMessage?: string;
}

export interface BatchUploadResponse {
  screeningId: number;
  totalSubmitted: number;
  acceptedFiles: number;
  failedFiles: number;
  batchTaskId?: number;
  items: BatchResumeItemDto[];
}

export interface CreateScreeningRequest {
  name: string;
  jdId?: number;
  jdTitle?: string;
  jdRawText?: string;
  sampleJdId?: number;
}

export interface UpdateScreeningItemRequest {
  decision?: ScreeningDecision;
  note?: string;
}

export interface ScreeningFilterParams {
  page?: number;
  size?: number;
  sort?: string;
  direction?: 'asc' | 'desc';
  decision?: ScreeningDecision | 'ALL';
  minScore?: number;
  maxScore?: number;
}
