import { apiClient } from './apiClient';
import type { AdminSkill, ApiResponse, AuditAction, AuditLogResponse, PageResponse, ReindexResponse } from '../types';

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

  // ===== N6 (G43): từ điển skill =====
  searchSkills: async (params: { q?: string; unmapped?: boolean; page: number; size: number }): Promise<PageResponse<AdminSkill>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<AdminSkill>>>('/admin/skills', { params });
    return response.data.result;
  },
  createSkill: async (data: { canonicalName: string; category?: string }): Promise<AdminSkill> =>
    (await apiClient.post<ApiResponse<AdminSkill>>('/admin/skills', data)).data.result,
  updateSkill: async (id: number, data: { canonicalName: string; category?: string }): Promise<AdminSkill> =>
    (await apiClient.put<ApiResponse<AdminSkill>>(`/admin/skills/${id}`, data)).data.result,
  deleteSkill: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/skills/${id}`);
  },
  addAlias: async (id: number, alias: string): Promise<AdminSkill> =>
    (await apiClient.post<ApiResponse<AdminSkill>>(`/admin/skills/${id}/aliases`, { alias })).data.result,
  removeAlias: async (id: number, aliasId: number): Promise<AdminSkill> =>
    (await apiClient.delete<ApiResponse<AdminSkill>>(`/admin/skills/${id}/aliases/${aliasId}`)).data.result,
  addRelation: async (id: number, skillId: number): Promise<AdminSkill> =>
    (await apiClient.post<ApiResponse<AdminSkill>>(`/admin/skills/${id}/relations`, { skillId })).data.result,
  removeRelation: async (id: number, relatedId: number): Promise<AdminSkill> =>
    (await apiClient.delete<ApiResponse<AdminSkill>>(`/admin/skills/${id}/relations/${relatedId}`)).data.result,
  mergeSkill: async (id: number, targetId: number): Promise<AdminSkill> =>
    (await apiClient.post<ApiResponse<AdminSkill>>(`/admin/skills/${id}/merge`, { skillId: targetId })).data.result,
};
