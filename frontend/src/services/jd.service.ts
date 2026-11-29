import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import { taskService } from './task.service';
import type {
  ApiResponse,
  JdCreateRequest,
  JdUpdateRequest,
  CvLinkRequest,
  JdResponse,
  JdSampleResponse,
  JdSubmitResponse,
  JdWeights,
  ImportedJdResponse,
  JobClosePreview,
} from '../types';

export const jdService = {
  /**
   * Create and parse a Job Description from raw text or sampleId.
   * - sampleId: POST /api/jds (đồng bộ, JD mẫu thường đã có sẵn nên trả về ngay)
   * - text (P3b, G32): POST /api/jds/submit → poll /api/tasks/{taskId} → GET /api/jds/{refId}.
   *   Server không phải giữ request vài giây chờ LLM; người gọi vẫn nhận JdResponse như trước.
   */
  createJobDescription: async (request: JdCreateRequest): Promise<JdResponse> => {
    if (request.sampleId) {
      const response = await apiClient.post<ApiResponse<JdResponse>>(API_ENDPOINTS.JDS.BASE, request);
      return response.data.result;
    }

    const submitted = await apiClient.post<ApiResponse<JdSubmitResponse>>(API_ENDPOINTS.JDS.SUBMIT, request);
    const task = await taskService.pollUntilDone(submitted.data.result.taskId, 1500, 120000);
    if (task.status !== 'DONE' || !task.refId) {
      throw new Error(task.errorMessage || 'Failed to analyze the job description');
    }
    return jdService.getJobDescriptionById(task.refId);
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

  /**
   * Delete a Job Description by ID
   * Endpoint: DELETE /api/jds/{id}
   */
  deleteJobDescription: async (id: number | string): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(API_ENDPOINTS.JDS.DETAIL(id));
  },

  /**
   * Explore active Job Descriptions (Public/Candidate/Recruiter)
   * Endpoint: GET /api/jds/explore
   */
  getExploreJobs: async (keyword?: string): Promise<JdResponse[]> => {
    const response = await apiClient.get<ApiResponse<JdResponse[]>>(
      API_ENDPOINTS.JDS.EXPLORE,
      { params: keyword ? { keyword } : undefined }
    );
    return response.data.result || [];
  },

  /**
   * N21: lấy chữ của trang tin tuyển dụng từ link (không lưu). Trang chặn / cần đăng nhập thì backend báo lỗi kèm lời nhắn tự copy.
   * Endpoint: POST /api/jds/fetch-url
   */
  fetchFromUrl: async (url: string): Promise<ImportedJdResponse> => {
    const response = await apiClient.post<ApiResponse<ImportedJdResponse>>(API_ENDPOINTS.JDS.FETCH_URL, { url });
    return response.data.result;
  },

  /** N36: PUT /api/jds/{id}: sửa tiêu đề + thông tin tin (nội dung JD giữ nguyên) */
  updateJobDescription: async (id: number, request: JdUpdateRequest): Promise<JdResponse> => {
    const response = await apiClient.put<ApiResponse<JdResponse>>(API_ENDPOINTS.JDS.DETAIL(id), request);
    return response.data.result;
  },

  /** N19: GET /api/jds/link-requests (ứng viên) */
  getLinkRequests: async (): Promise<CvLinkRequest[]> => {
    const response = await apiClient.get<ApiResponse<CvLinkRequest[]>>(API_ENDPOINTS.JDS.LINK_REQUESTS);
    return response.data.result || [];
  },

  /** N19: POST /api/jds/link-requests/{id}/respond?accept= */
  respondLinkRequest: async (id: number, accept: boolean): Promise<void> => {
    await apiClient.post(`${API_ENDPOINTS.JDS.LINK_REQUESTS}/${id}/respond`, null, { params: { accept } });
  },

  /** N39: GET /api/jds/saved (mới lưu trước, gồm cả tin đã đóng / hết hạn) */
  getSavedJobs: async (): Promise<JdResponse[]> => {
    const response = await apiClient.get<ApiResponse<JdResponse[]>>(API_ENDPOINTS.JDS.SAVED_LIST);
    return response.data.result || [];
  },

  /** N39: PUT / DELETE /api/jds/{id}/saved */
  setSaved: async (id: number, saved: boolean): Promise<void> => {
    if (saved) await apiClient.put(API_ENDPOINTS.JDS.SAVED(id));
    else await apiClient.delete(API_ENDPOINTS.JDS.SAVED(id));
  },

  /** N34: PUT /api/jds/{id}/headcount?count= (bỏ trống = không đặt) */
  updateHeadcount: async (id: number, count: number | null): Promise<JdResponse> => {
    const response = await apiClient.put<ApiResponse<JdResponse>>(API_ENDPOINTS.JDS.HEADCOUNT(id), null, {
      params: count == null ? undefined : { count },
    });
    return response.data.result;
  },

  /** N32: GET /api/jds/{id}/close-preview */
  getClosePreview: async (id: number): Promise<JobClosePreview> => {
    const response = await apiClient.get<ApiResponse<JobClosePreview>>(API_ENDPOINTS.JDS.CLOSE_PREVIEW(id));
    return response.data.result;
  },

  /** N32: POST /api/jds/{id}/close?rejectRemaining= */
  closeJob: async (id: number, rejectRemaining: boolean): Promise<JdResponse> => {
    const response = await apiClient.post<ApiResponse<JdResponse>>(API_ENDPOINTS.JDS.CLOSE(id), null, { params: { rejectRemaining } });
    return response.data.result;
  },

  /**
   * N3: trọng số chấm điểm riêng của tin (chủ tin); null = về mặc định.
   * Endpoint: PUT /api/jds/{id}/weights
   */
  updateJdWeights: async (id: number | string, weights: JdWeights | null): Promise<JdResponse> => {
    const response = await apiClient.put<ApiResponse<JdResponse>>(API_ENDPOINTS.JDS.WEIGHTS(id), weights);
    return response.data.result;
  },

  /**
   * Update JD Hiring status (OPEN / CLOSED)
   * Endpoint: PATCH /api/jds/{id}/status
   */
  updateJdStatus: async (
    id: number | string,
    status: 'OPEN' | 'CLOSED'
  ): Promise<JdResponse> => {
    const response = await apiClient.patch<ApiResponse<JdResponse>>(
      API_ENDPOINTS.JDS.STATUS(id),
      { status }
    );
    return response.data.result;
  },

  /**
   * Apply to a Job Description
   * Endpoint: POST /api/jds/{id}/apply
   */
  applyToJob: async (
    id: number | string,
    data: { resumeId: number; note?: string }
  ): Promise<any> => {
    const response = await apiClient.post<ApiResponse<any>>(
      API_ENDPOINTS.JDS.APPLY(id),
      data
    );
    return response.data.result;
  },

  /**
   * Get candidate applications for a JD (Recruiter)
   * Endpoint: GET /api/jds/{id}/applications
   */
  getJdApplications: async (id: number | string): Promise<any[]> => {
    const response = await apiClient.get<ApiResponse<any[]>>(
      API_ENDPOINTS.JDS.APPLICATIONS(id)
    );
    return response.data.result || [];
  },

  /**
   * Get list of jobs applied by current candidate
   * Endpoint: GET /api/jds/my-applications
   */
  getMyApplications: async (): Promise<any[]> => {
    const response = await apiClient.get<ApiResponse<any[]>>(
      API_ENDPOINTS.JDS.MY_APPLICATIONS
    );
    return response.data.result || [];
  },

  /**
   * Delete / remove candidate application
   * Endpoint: DELETE /api/jds/applications/{applicationId}
   */
  deleteJobApplication: async (applicationId: number | string): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(
      API_ENDPOINTS.JDS.APPLICATION_DELETE(applicationId)
    );
  },
};
