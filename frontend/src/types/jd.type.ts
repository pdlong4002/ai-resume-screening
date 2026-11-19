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

/** N5: INTERVIEW, OFFER thêm ở G83. Thứ tự = các bước pipeline; REJECTED đặt được ở bất kỳ bước nào. */
export type JobApplicationStatus = 'APPLIED' | 'REVIEWING' | 'SHORTLISTED' | 'INTERVIEW' | 'OFFER' | 'REJECTED';

export interface JdResponse {
  id: number;
  ownerId?: number;
  title: string;
  rawText: string;
  sourceType?: 'TEXT' | 'SAMPLE';
  minYears?: number;
  educationLevel?: string;
  status?: JdStatus;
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
  candidateId: number;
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
}

/** P3a: JD đang được phân tích ở nền (POST /api/jds/submit). Khi task DONE, refId của task là id JD. */
export interface JdSubmitResponse {
  taskId: number;
}
