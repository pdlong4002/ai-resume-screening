import type { JobApplicationStatus } from './jd.type';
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
  /** N18: thẻ pipeline của CV này trong tin của phiên (null = chưa đưa vào) */
  pipelineApplicationId?: number | null;
  pipelineStatus?: JobApplicationStatus | null;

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

/** N15: thống kê cho cả phiên lọc (không phụ thuộc trang đang xem). */
export interface ScreeningStatsResponse {
  totalItems: number;
  scoredCount: number;
  avgScore: number | null;
  maxScore: number | null;
  minScore: number | null;
  /** <50, 50-69, 70-79, 80-89, 90+ theo thứ tự */
  scoreBrackets: { label: string; count: number }[];
  avgSkill: number | null;
  avgSemantic: number | null;
  avgExperience: number | null;
  avgEducation: number | null;
  shortlisted: number;
  rejected: number;
  pending: number;
}

/** N4: trạng thái một skill của JD ở một ứng viên (theo breakdown đã lưu). */
export type CompareSkillStatus = 'MATCHED' | 'PARTIAL' | 'MISSING';

export interface CompareSkillCell {
  status: CompareSkillStatus;
  /** Khi PARTIAL: skill liên quan ứng viên có */
  candidateHas?: string | null;
}

export interface CompareSkillRow {
  skill: string;
  type: 'REQUIRED' | 'PREFERRED';
  /** Cùng thứ tự với candidates; null = ứng viên chưa có kết quả match */
  cells: (CompareSkillCell | null)[];
}

/** N4: so sánh 2–3 ứng viên trong một phiên (GET /api/screenings/{id}/compare). */
export interface ScreeningCompareResponse {
  screeningId: number;
  blindMode: boolean;
  candidates: ScreeningItemResponse[];
  skills: CompareSkillRow[];
}
