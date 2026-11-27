export type ResumeStatus = 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED';

export interface EducationItem {
  school?: string;
  degree?: string;
  major?: string;
  startYear?: number;
  endYear?: number;
}

export interface ExperienceItem {
  company?: string;
  title?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  technologies?: string[];
}

export interface ProjectItem {
  name?: string;
  description?: string;
  technologies?: string[];
}

export interface ResumeSkillsData {
  languages?: string[];
  frameworks?: string[];
  databases?: string[];
  cloud?: string[];
  tools?: string[];
  other?: string[];
}

export interface ResumeStructuredData {
  fullName?: string;
  email?: string;
  education?: EducationItem[];
  experience?: ExperienceItem[];
  projects?: ProjectItem[];
  skills?: ResumeSkillsData;
  certifications?: string[];
  totalYearsExperience?: number;
  highestEducationLevel?: string;
}

export interface ResumeResponse {
  /** N28: ứng viên công khai CV cho nhà tuyển dụng */
  openToRecruiters?: boolean;
  id: number;
  ownerId: number;
  screeningId?: number;
  /** N10: bản CV cũ hơn mà bản này thay thế */
  previousResumeId?: number;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  rawText?: string;
  parsedData?: ResumeStructuredData;
  status: ResumeStatus;
  /** N14c: ảnh chủ CV ở Kho ứng viên (chỉ khi ứng viên cho nhà tuyển dụng xem) */
  ownerAvatarUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ResumeUploadResponse {
  resumeId: number;
  taskId: number;
  status: ResumeStatus;
  originalFilename: string;
  previousResumeId?: number;
}
