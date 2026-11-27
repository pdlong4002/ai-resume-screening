export interface ScoreBreakdown {
  skill?: number | null;
  semantic?: number | null;
  experience?: number | null;
  education?: number | null;
}

/** Độ mạnh bằng chứng của một skill khớp (N9): WORK > PROJECT > LISTED. Chỉ hiển thị, không đổi điểm. */
export type EvidenceStrength = 'WORK' | 'PROJECT' | 'LISTED';

export interface SkillEvidenceView {
  strength: EvidenceStrength;
  /** Đoạn trích nguyên văn từ CV (đã được kiểm tra là có thật trong CV) */
  quotes?: string[];
  /** Với khớp một phần: skill liên quan mà ứng viên có */
  via?: string | null;
}

/** Khớp một phần: JD cần `jd`, ứng viên có skill liên quan `candidateHas`. Tên field khớp với backend (F16). */
export interface PartialMatch {
  jd: string;
  candidateHas: string;
}

export interface MatchExplanation {
  summary: string;
  suggestions: string[];
}

export interface MatchResponse {
  id: number;
  resumeId: number;
  resumeFilename: string;
  jdId: number;
  jdTitle: string;
  score: number;
  breakdown?: ScoreBreakdown;
  explanation?: MatchExplanation;
  matchedSkills: string[];
  partialSkills: PartialMatch[];
  missingSkills: string[];
  weightsUsed?: Record<string, number>;
  /** Bằng chứng từ CV cho từng skill khớp (key = tên skill trong JD) */
  skillEvidence?: Record<string, SkillEvidenceView>;
  /** Skill ứng viên tự xác nhận; không làm đổi điểm chính thức */
  claimedSkills?: string[];
  /** Điểm nếu tính skill tự xác nhận; null khi chưa xác nhận skill nào */
  scoreWithClaims?: number | null;
  formulaVersion: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MatchRequest {
  resumeId: number;
  jdId: number;
}

export type SkillRequirement = 'REQUIRED' | 'PREFERRED';
export type SkillGapStatus = 'MISSING' | 'PARTIAL';

export interface SkillImpact {
  skill: string;
  requirement: SkillRequirement;
  currentStatus: SkillGapStatus;
  /** Số điểm tổng tăng thêm nếu có skill này */
  gain: number;
  claimed: boolean;
}

export interface SimulationResponse {
  matchId: number;
  officialScore: number;
  currentScore: number;
  simulatedScore: number;
  delta: number;
  selectedSkills: string[];
  simulatedBreakdown?: ScoreBreakdown;
  weightsUsed?: Record<string, number>;
  skillImpacts: SkillImpact[];
  claimedSkills: string[];
}

/** Tóm tắt Fit Report gắn với hồ sơ ứng tuyển (N8); chi tiết lấy qua GET /matches/{matchId}. */
export interface FitSummary {
  matchId: number;
  score: number;
  scoreWithClaims?: number | null;
  matchedCount: number;
  missingSkills: string[];
  claimedSkills: string[];
}

/** N10: điểm qua từng phiên bản CV, nhóm theo JD (GET /api/matches/history) */
export interface ScoreHistoryVersion {
  resumeId: number;
  /** 1 = bản cũ nhất */
  version: number;
  originalFilename: string;
  uploadedAt?: string;
}

export interface ScoreHistoryPoint {
  resumeId: number;
  version: number;
  matchId: number;
  score: number;
  matchedAt?: string;
}

export interface ScoreHistorySeries {
  jdId: number;
  jdTitle: string;
  points: ScoreHistoryPoint[];
}

export interface ScoreHistoryResponse {
  versions: ScoreHistoryVersion[];
  series: ScoreHistorySeries[];
}

/** N2: một dòng CV được AI viết lại (đã qua guardrail: không thêm skill hay con số mới). */
export interface CvRewriteSuggestion {
  section: 'EXPERIENCE' | 'PROJECT';
  source: string | null;
  original: string;
  rewritten: string;
}

export interface CvRewriteResponse {
  suggestions: CvRewriteSuggestion[];
  /** Skill JD cần mà CV chưa có (engine tính): chỉ ghi vào CV nếu thật sự có */
  missingSkills: string[];
  /** N23: trả lại bản đã lưu từ lần trước (không gọi AI) */
  saved: boolean;
}

/** N26: một gợi ý (việc làm cho CV, hoặc ứng viên cho tin). Điểm engine, bỏ phần semantic. */
export interface Recommendation {
  id: number;
  title: string;
  /** N29: tên công ty (gợi ý việc làm) */
  subtitle?: string | null;
  /** N28: ứng viên chỉ thấy vì đã công khai CV; thêm vào bảng = mời ứng tuyển */
  openProfile?: boolean;
  score: number;
  matched: string[];
  missing: string[];
}
