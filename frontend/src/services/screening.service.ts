import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type {
  AddToPipelineResult,
  ApiResponse,
  PageResponse,
  ScreeningResponse,
  ScreeningStatsResponse,
  ScreeningItemResponse,
  BatchUploadResponse,
  CreateScreeningRequest,
  UpdateScreeningItemRequest,
  ScreeningFilterParams,
  ScreeningCompareResponse,
} from '../types';

export const screeningService = {
  /**
   * Tạo phiên sàng lọc mới kèm Job Description
   * Endpoint: POST /api/screenings
   */
  createScreening: async (data: CreateScreeningRequest): Promise<ScreeningResponse> => {
    const response = await apiClient.post<ApiResponse<ScreeningResponse>>(
      API_ENDPOINTS.SCREENINGS.BASE,
      data
    );
    return response.data.result;
  },

  /**
   * Lấy danh sách các phiên sàng lọc của nhà tuyển dụng (phân trang)
   * Endpoint: GET /api/screenings
   */
  getMyScreenings: async (page = 1, size = 10): Promise<PageResponse<ScreeningResponse>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<ScreeningResponse>>>(
      API_ENDPOINTS.SCREENINGS.BASE,
      { params: { page, size } }
    );
    return response.data.result;
  },

  /**
   * Lấy chi tiết thông tin phiên sàng lọc theo ID
   * Endpoint: GET /api/screenings/{id}
   */
  /** N15: thống kê cho cả phiên. Endpoint: GET /api/screenings/{id}/stats */
  getScreeningStats: async (id: number | string): Promise<ScreeningStatsResponse> => {
    const response = await apiClient.get<ApiResponse<ScreeningStatsResponse>>(`${API_ENDPOINTS.SCREENINGS.DETAIL(id)}/stats`);
    return response.data.result;
  },

  getScreeningById: async (id: number | string): Promise<ScreeningResponse> => {
    const response = await apiClient.get<ApiResponse<ScreeningResponse>>(
      API_ENDPOINTS.SCREENINGS.DETAIL(id)
    );
    return response.data.result;
  },

  /**
   * Upload batch nhiều file CV (20-50 files) vào phiên sàng lọc
   * Endpoint: POST /api/screenings/{id}/resumes
   */
  uploadBatchResumes: async (
    id: number | string,
    files: File[]
  ): Promise<BatchUploadResponse> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await apiClient.post<ApiResponse<BatchUploadResponse>>(
      API_ENDPOINTS.SCREENINGS.RESUMES(id),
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
   * Nhập danh sách ứng viên có sẵn từ Kho ứng viên (Talent Pool) vào phiên sàng lọc
   * Endpoint: POST /api/screenings/{id}/import-resumes
   */
  /** N30B: Shortlist N người điểm cao nhất và đưa vào bảng Tuyển dụng. POST /api/screenings/{id}/top-to-pipeline?count= */
  moveTopToPipeline: async (id: number | string, count: number): Promise<AddToPipelineResult[]> => {
    const response = await apiClient.post<ApiResponse<AddToPipelineResult[]>>(API_ENDPOINTS.SCREENINGS.TOP_TO_PIPELINE(id), null, {
      params: { count },
    });
    return response.data.result;
  },

  importResumes: async (
    id: number | string,
    resumeIds: number[]
  ): Promise<BatchUploadResponse> => {
    const response = await apiClient.post<ApiResponse<BatchUploadResponse>>(
      API_ENDPOINTS.SCREENINGS.IMPORT(id),
      { resumeIds }
    );
    return response.data.result;
  },

  /**
   * Lấy danh sách kết quả sàng lọc ứng viên (phân trang, lọc điểm, lọc decision, sắp xếp)
   * Endpoint: GET /api/screenings/{id}/results
   */
  getScreeningResults: async (
    id: number | string,
    params: ScreeningFilterParams = {}
  ): Promise<PageResponse<ScreeningItemResponse>> => {
    const queryParams: Record<string, string | number> = {
      page: params.page ?? 1,
      size: params.size ?? 20,
      sort: params.sort ?? 'score',
      direction: params.direction ?? 'desc',
    };

    if (params.decision && params.decision !== 'ALL') {
      queryParams.decision = params.decision;
    }
    if (params.minScore !== undefined && params.minScore !== null) {
      queryParams.minScore = params.minScore;
    }
    if (params.maxScore !== undefined && params.maxScore !== null) {
      queryParams.maxScore = params.maxScore;
    }

    const response = await apiClient.get<ApiResponse<PageResponse<ScreeningItemResponse>>>(
      API_ENDPOINTS.SCREENINGS.RESULTS(id),
      { params: queryParams }
    );
    return response.data.result;
  },

  /**
   * Cập nhật quyết định (Shortlist / Reject) và ghi chú của nhà tuyển dụng
   * Endpoint: PATCH /api/screenings/{id}/items/{itemId}
   */
  updateItemDecision: async (
    id: number | string,
    itemId: number | string,
    data: UpdateScreeningItemRequest
  ): Promise<ScreeningItemResponse> => {
    const response = await apiClient.patch<ApiResponse<ScreeningItemResponse>>(
      API_ENDPOINTS.SCREENINGS.ITEM(id, itemId),
      data
    );
    return response.data.result;
  },

  /**
   * Bật/tắt sàng lọc ẩn danh (N11): che tên, email, tên file, tên trường và text CV
   * Endpoint: PATCH /api/screenings/{id}/blind-mode
   */
  updateBlindMode: async (id: number | string, enabled: boolean): Promise<ScreeningResponse> => {
    const response = await apiClient.patch<ApiResponse<ScreeningResponse>>(
      API_ENDPOINTS.SCREENINGS.BLIND_MODE(id),
      { enabled }
    );
    return response.data.result;
  },

  /**
   * N4: so sánh 2–3 ứng viên (id screening item) trong phiên
   * Endpoint: GET /api/screenings/{id}/compare?itemIds=1,2,3
   */
  compareItems: async (id: number | string, itemIds: number[]): Promise<ScreeningCompareResponse> => {
    const response = await apiClient.get<ApiResponse<ScreeningCompareResponse>>(
      API_ENDPOINTS.SCREENINGS.COMPARE(id),
      // Nối bằng dấu phẩy: axios mặc định gửi itemIds[]=…, Spring không đọc được
      { params: { itemIds: itemIds.join(',') } }
    );
    return response.data.result;
  },

  /**
   * Tải file CSV báo cáo kết quả sàng lọc
   * Endpoint: GET /api/screenings/{id}/export.csv
   */
  exportScreeningCsv: async (id: number | string): Promise<Blob> => {
    const response = await apiClient.get(API_ENDPOINTS.SCREENINGS.EXPORT(id), {
      responseType: 'blob',
    });
    return response.data;
  },

  /**
   * Xóa phiên sàng lọc
   * Endpoint: DELETE /api/screenings/{id}
   */
  deleteScreening: async (id: number | string): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(API_ENDPOINTS.SCREENINGS.DETAIL(id));
  },
};
