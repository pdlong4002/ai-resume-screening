import { apiClient } from './apiClient';
import { API_ENDPOINTS, STORAGE_KEYS } from '../constants';
import { useAuthStore } from '../store';
import type { ApiResponse, ResumeResponse, ResumeUploadResponse, PageResponse } from '../types';

export const resumeService = {
  /**
   * Upload resume file (PDF or DOCX <= 5MB)
   * Endpoint: POST /api/resumes
   * previousResumeId (N10): bản CV cũ mà file này là bản mới; hệ thống tự match lại các JD bản cũ đã match.
   */
  uploadResume: async (file: File, previousResumeId?: number): Promise<ResumeUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    if (previousResumeId) {
      formData.append('previousResumeId', String(previousResumeId));
    }

    const response = await apiClient.post<ApiResponse<ResumeUploadResponse>>(
      API_ENDPOINTS.RESUMES.BASE,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.result;
  },

  /**
   * Get all resumes of current user
   * Endpoint: GET /api/resumes/me
   */
  getMyResumes: async (): Promise<ResumeResponse[]> => {
    const response = await apiClient.get<ApiResponse<ResumeResponse[]>>(
      API_ENDPOINTS.RESUMES.MY
    );
    return response.data.result || [];
  },

  /**
   * Get resume details by ID
   * Endpoint: GET /api/resumes/{id}
   */
  getResumeById: async (id: number | string): Promise<ResumeResponse> => {
    const response = await apiClient.get<ApiResponse<ResumeResponse>>(
      API_ENDPOINTS.RESUMES.DETAIL(id)
    );
    return response.data.result;
  },

  /**
   * Delete resume by ID
   * Endpoint: DELETE /api/resumes/{id}
   */
  /** N28: bật / tắt công khai CV cho nhà tuyển dụng. PATCH /api/resumes/{id}/open-to-recruiters?open= */
  setOpenToRecruiters: async (id: number, open: boolean): Promise<ResumeResponse> => {
    const response = await apiClient.patch<ApiResponse<ResumeResponse>>(API_ENDPOINTS.RESUMES.OPEN_TO_RECRUITERS(id), null, { params: { open } });
    return response.data.result;
  },

  deleteResume: async (id: number | string): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(API_ENDPOINTS.RESUMES.DETAIL(id));
  },

  /**
   * Get authenticated file view/download URL
   * Endpoint: GET /api/resumes/{id}/file?token=...
   */
  getResumeFileUrl: (id: number | string): string => {
    const token =
      useAuthStore.getState().accessToken ||
      localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const baseUrl = `${API_ENDPOINTS.RESUMES.BASE}/${id}/file`;
    return token ? `${baseUrl}?token=${encodeURIComponent(token)}` : baseUrl;
  },

  /**
   * Fetch resume file as Blob URL for embedded iframe preview
   * Endpoint: GET /api/resumes/{id}/file
   */
  getResumeBlobUrl: async (id: number | string): Promise<string> => {
    const response = await apiClient.get(`${API_ENDPOINTS.RESUMES.BASE}/${id}/file`, {
      responseType: 'blob',
    });
    const contentType = (response.headers['content-type'] as string) || 'application/pdf';
    const blob = new Blob([response.data], {
      type: contentType,
    });
    return window.URL.createObjectURL(blob);
  },

  /**
   * Search candidate talent pool with optional AI query, skill, and minYears
   * Endpoint: GET /api/resumes/talent-pool
   */
  getTalentPool: async (params?: {
    query?: string;
    skill?: string;
    minYears?: number;
    page?: number;
    size?: number;
  }): Promise<PageResponse<ResumeResponse>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<ResumeResponse>>>(
      `${API_ENDPOINTS.RESUMES.BASE}/talent-pool`,
      { params }
    );
    return response.data.result;
  },
};
