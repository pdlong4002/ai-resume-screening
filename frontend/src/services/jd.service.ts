import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type { ApiResponse, JdCreateRequest, JdResponse, JdSampleResponse } from '../types';

export const jdService = {
  /**
   * Create and parse a Job Description from raw text or sampleId
   * Endpoint: POST /api/jds
   */
  createJobDescription: async (request: JdCreateRequest): Promise<JdResponse> => {
    const response = await apiClient.post<ApiResponse<JdResponse>>(
      API_ENDPOINTS.JDS.BASE,
      request
    );
    return response.data.result;
  },

  /**
   * Get pre-seeded sample Job Descriptions
   * Endpoint: GET /api/jds/samples
   */
  getSampleJds: async (): Promise<JdSampleResponse[]> => {
    const response = await apiClient.get<ApiResponse<JdSampleResponse[]>>(
      API_ENDPOINTS.JDS.SAMPLES
    );
    return response.data.result || [];
  },

  /**
   * Get specific Job Description by ID
   * Endpoint: GET /api/jds/{id}
   */
  getJobDescriptionById: async (id: number | string): Promise<JdResponse> => {
    const response = await apiClient.get<ApiResponse<JdResponse>>(
      API_ENDPOINTS.JDS.DETAIL(id)
    );
    return response.data.result;
  },

  /**
   * Get all JDs created by currently authenticated user
   * Endpoint: GET /api/jds/me
   */
  getMyJobDescriptions: async (): Promise<JdResponse[]> => {
    const response = await apiClient.get<ApiResponse<JdResponse[]>>(
      `${API_ENDPOINTS.JDS.BASE}/me`
    );
    return response.data.result || [];
  },
};
