import type { JobApplicationStatus } from '../types';
import type { BadgeTone } from '../ui';

/** N5: các bước của pipeline ứng tuyển theo thứ tự (REJECTED nằm ngoài, đặt được ở bước nào cũng được). */
export const APPLICATION_PIPELINE: JobApplicationStatus[] = ['APPLIED', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'OFFER'];

/** Mọi trạng thái, dùng cho ô chọn của recruiter. */
export const APPLICATION_STATUSES: JobApplicationStatus[] = [...APPLICATION_PIPELINE, 'REJECTED'];

/** Màu badge dùng chung cho trang Đơn ứng tuyển, Tổng quan và danh sách ứng viên. */
export const APPLICATION_STATUS_TONE: Record<JobApplicationStatus, BadgeTone> = {
  APPLIED: 'info',
  REVIEWING: 'warning',
  SHORTLISTED: 'success',
  INTERVIEW: 'brand',
  OFFER: 'success',
  REJECTED: 'danger',
};
