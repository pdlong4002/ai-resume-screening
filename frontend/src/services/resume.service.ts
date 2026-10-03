import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type { ApiResponse, ResumeResponse, ResumeUploadResponse } from '../types';

export const resumeService = {
  /**
   * Upload resume file (PDF or DOCX <= 5MB)
   * Endpoint: POST /api/resumes
   */
  uploadResume: async (file: File): Promise<ResumeUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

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
  deleteResume: async (id: number | string): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(API_ENDPOINTS.RESUMES.DETAIL(id));
  },
};
