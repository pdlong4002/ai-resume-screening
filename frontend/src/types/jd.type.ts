import type { FitSummary } from './match.type';
export interface SkillItem {
  id: number;
  canonicalName: string;
  category?: string;
  type?: 'REQUIRED' | 'PREFERRED';
}

export interface JdStructuredData {
  title?: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  minYears?: number;
  educationLevel?: string;
  responsibilities?: string[];
  location?: string;
  workMode?: string;
}

export type JdStatus = 'OPEN' | 'CLOSED';

/** N40: email đã gửi cho ứng viên của thẻ */
export interface CandidateEmail {
  id: number;
  to: string;
  subject: string;
  sentByName?: string | null;
  sentAt: string;
}

/** N19: yêu cầu xác nhận CV nhà tuyển dụng tải lên là của mình */
export interface CvLinkRequest {
  id: number;
  jdId: number;
  jdTitle: string;
  company?: string | null;
  resumeFilename?: string | null;
  createdAt: string;
}

/** N38: mẫu tin nhắn của recruiter */
export type MessageTemplateKind = 'INTERVIEW' | 'OFFER' | 'REJECTION';
export interface MessageTemplate {
  id: number;
  kind: MessageTemplateKind;
  name: string;
  body: string;
}

export type WorkMode = 'ONSITE' | 'HYBRID' | 'REMOTE';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT';
export type JobLevel = 'INTERN' | 'FRESHER' | 'JUNIOR' | 'MIDDLE' | 'SENIOR' | 'LEAD';

/** N36: thông tin tin do recruiter điền (mirror JdPostingDetails). Lương VND / tháng, null = thỏa thuận; hạn nộp `YYYY-MM-DD`. */
export interface JdPostingDetails {
  companyName?: string | null;
  location?: string | null;
  workMode?: WorkMode | null;
  employmentType?: EmploymentType | null;
  jobLevel?: JobLevel | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  applicationDeadline?: string | null;
  headcount?: number | null;
}

/** N5: INTERVIEW, OFFER (G83); N18: HIRED (G103). Thứ tự = các bước pipeline; REJECTED đặt được ở bất kỳ bước nào. */
export type JobApplicationStatus = 'APPLIED' | 'REVIEWING' | 'SHORTLISTED' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED';

/** N18: thẻ pipeline đến từ đâu (chỉ recruiter thấy) */
export type ApplicationSource = 'APPLICATION' | 'SCREENING' | 'TALENT_POOL';

/** N18: lý do loại (chỉ recruiter thấy) */
export type RejectionReason = 'NOT_FIT' | 'CANDIDATE_DECLINED' | 'WITHDRAWN' | 'CANCELLED_AFTER_HIRE' | 'JOB_CLOSED' | 'OTHER';

export type OfferStatus = 'SENT' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED';

/** N18: offer gần nhất của một hồ sơ */
export interface OfferResponse {
  id: number;
  status: OfferStatus;
  /** status = SENT nhưng đã qua hạn trả lời */
  expired: boolean;
  startDate?: string | null;
  salaryText?: string | null;
  note?: string | null;
  expiresAt?: string | null;
  declineReason?: string | null;
  sentAt: string;
  respondedAt?: string | null;
}

export interface JdResponse {
  id: number;
  ownerId?: number;
  title: string;
  rawText: string;
  sourceType?: 'TEXT' | 'SAMPLE';
  minYears?: number;
  educationLevel?: string;
  status?: JdStatus;
  /** N36: giá trị recruiter đã điền cho tin */
  posting?: JdPostingDetails | null;
  /** N36: quá hạn nộp hồ sơ */
  expired?: boolean;
  /** N29/N36: công ty hiển thị (điền cho tin, không có thì lấy hồ sơ recruiter) */
  companyName?: string | null;
  /** N34: số người cần tuyển; null nếu chưa đặt */
  headcount?: number | null;
  /** N3: trọng số chấm điểm riêng (phần trăm, tổng 100); null = mặc định */
  weights?: JdWeights | null;
  applicationsCount?: number;
  hasApplied?: boolean;
  parsedData?: JdStructuredData;
  requiredSkills?: SkillItem[];
  preferredSkills?: SkillItem[];
  responsibilities?: string[];
  location?: string;
  workMode?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface JobApplicationResponse {
  id: number;
  jdId: number;
  jdTitle?: string;
  /** N18: null khi thẻ do recruiter thêm (CV không gắn tài khoản ứng viên) */
  candidateId: number | null;
  candidateName?: string;
  candidateEmail?: string;
  /** N14: chỉ có khi ứng viên cho nhà tuyển dụng xem ảnh */
  candidateAvatarUrl?: string | null;
  resumeId: number;
  resumeFilename?: string;
  resumeExperienceYears?: number;
  resumeEducationLevel?: string;
  resumeSkills?: string[];
  note?: string;
  status: JobApplicationStatus;
  createdAt: string;
  /** N18: lúc vào bước hiện tại */
  stageChangedAt?: string | null;
  /** N18: chỉ có ở góc nhìn recruiter */
  source?: ApplicationSource | null;
  rejectionReason?: RejectionReason | null;
  /** N38: lời nhắn khi loại (ứng viên thấy) */
  rejectionMessage?: string | null;
  recruiterNote?: string | null;
  /** F25: thẻ do nhà tuyển dụng đưa vào (từ Kho / phiên lọc), không phải ứng viên tự nộp */
  invitedByRecruiter?: boolean;
  /** N18: offer gần nhất, null nếu chưa từng gửi */
  offer?: OfferResponse | null;
  /** N20: lịch phỏng vấn hiện hành, null nếu chưa đặt */
  interview?: InterviewInfo | null;
  /** N25: phiếu đánh giá phỏng vấn (chỉ recruiter thấy) */
  interviewFeedback?: InterviewFeedbackInfo | null;
  /** Fit Report (N8): null nếu CV chưa được match với JD này */
  fit?: FitSummary | null;
}

export interface JdApplyRequest {
  resumeId: number;
  note?: string;
}

export interface JdSampleResponse {
  id: number;
  title: string;
  rawText?: string;
  summary?: string;
  minYears?: number;
  educationLevel?: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  parsedData?: {
    title?: string;
    requiredSkills?: string[];
    preferredSkills?: string[];
    minYearsExperience?: number;
    educationLevel?: string;
    responsibilities?: string[];
    location?: string;
    workMode?: string;
  };
}

export interface JdCreateRequest {
  text?: string;
  sampleId?: number;
  title?: string;
  posting?: JdPostingDetails;
}

/** N36: PUT /api/jds/{id} */
export interface JdUpdateRequest {
  title: string;
  posting: JdPostingDetails;
}

/** P3a: JD đang được phân tích ở nền (POST /api/jds/submit). Khi task DONE, refId của task là id JD. */
export interface JdSubmitResponse {
  taskId: number;
}

/** N18: một cột của bảng pipeline */
export interface PipelineColumn {
  status: JobApplicationStatus;
  count: number;
  /** Chờ lâu nhất ở bước này trước */
  cards: JobApplicationResponse[];
}

/** N18: GET /jds/{id}/pipeline */
export interface PipelineBoardResponse {
  jdId: number;
  jdTitle: string;
  total: number;
  columns: PipelineColumn[];
}

/** N18: kết quả thêm từng CV vào pipeline */
export interface AddToPipelineResult {
  resumeId: number;
  outcome: 'ADDED' | 'ALREADY_IN_PIPELINE' | 'NOT_FOUND' | 'FORBIDDEN' | 'NOT_SHORTLISTED';
  applicationId?: number | null;
  status?: JobApplicationStatus | null;
}

/** N18: một mục lịch sử bước (ứng viên xem thì không có actorName, rejectionReason) */
export interface StageEventResponse {
  /** null = thẻ vừa được tạo */
  fromStatus?: JobApplicationStatus | null;
  toStatus: JobApplicationStatus;
  rejectionReason?: RejectionReason | null;
  actorName?: string | null;
  createdAt: string;
}

/** N18: gửi offer. startDate dạng YYYY-MM-DD; expiresAt là ISO instant. */
export interface SendOfferRequest {
  startDate?: string;
  salaryText?: string;
  note?: string;
  expiresAt?: string;
}

/** N3: trọng số chấm điểm riêng của một tin, theo phần trăm (tổng 100). */
export interface JdWeights {
  skill: number;
  semantic: number;
  experience: number;
  education: number;
}

/** N20: hình thức + lịch phỏng vấn (khớp InterviewInfo ở backend; at là ISO). */
export type InterviewMode = 'ONLINE' | 'ONSITE' | 'PHONE';

export interface InterviewInfo {
  at: string;
  mode: InterviewMode;
  location?: string | null;
  message?: string | null;
}

export interface ScheduleInterviewRequest {
  at: string;
  mode: InterviewMode;
  location?: string;
  message?: string;
}

/** N21: nội dung lấy từ link tin tuyển dụng (chưa lưu). */
export interface ImportedJdResponse {
  title: string | null;
  text: string;
  url: string;
  /** true khi AI đã lọc chỉ giữ phần tin tuyển dụng */
  cleaned: boolean;
}

/** N24: báo cáo tuyển dụng của một tin (khớp RecruitmentReportResponse). */
export interface RecruitmentReport {
  totalCandidates: number;
  funnel: { stage: JobApplicationStatus; reached: number; current: number }[];
  currentlyRejected: number;
  avgDaysInStage: Partial<Record<JobApplicationStatus, number>>;
  avgDaysToHire: number | null;
  bySource: Record<string, number>;
  rejectionReasons: Record<string, number>;
  offers: { sent: number; accepted: number; declined: number; pending: number; withdrawnOrExpired: number };
}

/** N25: phiếu đánh giá phỏng vấn (mỗi tiêu chí 1–5). */
export type InterviewRecommendation = 'STRONG_YES' | 'YES' | 'NO' | 'STRONG_NO';

export interface InterviewFeedbackInfo {
  technical: number;
  problemSolving: number;
  communication: number;
  attitude: number;
  average: number;
  recommendation: InterviewRecommendation;
  comment?: string | null;
  at: string;
}

export interface InterviewFeedbackRequest {
  technical: number;
  problemSolving: number;
  communication: number;
  attitude: number;
  recommendation: InterviewRecommendation;
  comment?: string;
}

/** N32: tóm tắt trước khi đóng tin. */
export interface JobClosePreview {
  activeCandidates: number;
  pendingOffers: number;
  upcomingInterviews: number;
  hired: number;
}
