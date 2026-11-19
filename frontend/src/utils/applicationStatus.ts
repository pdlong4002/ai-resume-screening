import type { JobApplicationStatus } from '../types';
import type { BadgeTone } from '../ui';

/** N5: các bước của pipeline ứng tuyển theo thứ tự (REJECTED nằm ngoài, đặt được ở bước nào cũng được). */
export const APPLICATION_PIPELINE: JobApplicationStatus[] = ['APPLIED', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'OFFER', 'HIRED'];

/** Ô chọn của recruiter: không có HIRED (ứng viên có tài khoản chỉ thành Đã tuyển khi tự nhận offer, N18). */
export const APPLICATION_STATUSES: JobApplicationStatus[] = [...APPLICATION_PIPELINE.filter((s) => s !== 'HIRED'), 'REJECTED'];

/** Màu badge dùng chung cho trang Đơn ứng tuyển, Tổng quan và danh sách ứng viên. */
export const APPLICATION_STATUS_TONE: Record<JobApplicationStatus, BadgeTone> = {
  APPLIED: 'info',
  REVIEWING: 'warning',
  SHORTLISTED: 'success',
  INTERVIEW: 'brand',
  OFFER: 'warning',
  HIRED: 'success',
  REJECTED: 'danger',
};
