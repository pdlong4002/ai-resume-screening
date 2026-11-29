import type { JobApplicationStatus } from './jd.type';

/** N5, N18: loại thông báo in-app (khớp NotificationType ở backend). */
export type NotificationType = 'APPLICATION_STATUS_CHANGED' | 'OFFER_SENT' | 'OFFER_RESPONDED' | 'APPLICATION_INVITED' | 'INTERVIEW_SCHEDULED' | 'CV_LINK_REQUESTED';

/** Gộp các trường metadata của mọi loại; trường nào có tùy loại. */
export interface NotificationMetadata {
  jdId?: number;
  jdTitle?: string;
  /** APPLICATION_STATUS_CHANGED */
  from?: JobApplicationStatus | 'null';
  to?: JobApplicationStatus;
  /** OFFER_SENT, OFFER_RESPONDED */
  offerId?: number;
  /** INTERVIEW_SCHEDULED: thời điểm (ISO) và hình thức */
  at?: string;
  mode?: string;
  /** OFFER_RESPONDED (thông báo cho recruiter) */
  candidateName?: string;
  accepted?: boolean;
  /** CV_LINK_REQUESTED (N19): công ty / tên nhà tuyển dụng */
  company?: string | null;
}

export interface NotificationResponse {
  id: number;
  type: NotificationType;
  /** id hồ sơ ứng tuyển */
  refId?: number | null;
  /** Dữ liệu để dựng câu theo ngôn ngữ đang chọn */
  metadata: NotificationMetadata & Record<string, unknown>;
  read: boolean;
  createdAt: string;
}
