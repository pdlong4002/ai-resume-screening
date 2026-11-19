import type { JobApplicationStatus } from './jd.type';

/** N5: loại thông báo in-app (khớp NotificationType ở backend). */
export type NotificationType = 'APPLICATION_STATUS_CHANGED';

export interface ApplicationStatusChangedMetadata {
  jdId?: number;
  jdTitle?: string;
  from?: JobApplicationStatus | 'null';
  to?: JobApplicationStatus;
}

export interface NotificationResponse {
  id: number;
  type: NotificationType;
  /** APPLICATION_STATUS_CHANGED: id hồ sơ ứng tuyển */
  refId?: number | null;
  /** Dữ liệu để dựng câu theo ngôn ngữ đang chọn */
  metadata: ApplicationStatusChangedMetadata & Record<string, unknown>;
  read: boolean;
  createdAt: string;
}
