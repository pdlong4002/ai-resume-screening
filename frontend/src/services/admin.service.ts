import { apiClient } from './apiClient';
import type { ApiResponse, AuditAction, AuditLogResponse, PageResponse, ReindexResponse } from '../types';

/** N17: API dành cho ADMIN (/api/admin/**). */
export const adminService = {
  /** Index lại toàn bộ CV READY và JD vào vector store (chạy nền). */
  reindexVectorStore: async (): Promise<ReindexResponse> => {
    const response = await apiClient.post<ApiResponse<ReindexResponse>>('/admin/vector-store/reindex');
    return response.data.result;
  },

  getAuditLogs: async (params: { action?: AuditAction; page: number; size: number }): Promise<PageResponse<AuditLogResponse>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<AuditLogResponse>>>('/admin/audit-logs', { params });
    return response.data.result;
  },
};
