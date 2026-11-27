import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type {
  ApiResponse,
  MatchRequest,
  MatchResponse,
  PageResponse,
  ScoreHistoryResponse,
  SimulationResponse,
  CvRewriteResponse,
  Recommendation,
} from '../types';

export const matchingService = {
  /**
   * Run or fetch deterministic matching between a resume and JD
   * Endpoint: POST /api/matches
   */
  matchResumeWithJd: async (request: MatchRequest): Promise<MatchResponse> => {
    const response = await apiClient.post<ApiResponse<MatchResponse>>(
      API_ENDPOINTS.MATCHES.BASE,
      request
    );
    return response.data.result;
  },

  /**
   * Get specific match result by ID
   * Endpoint: GET /api/matches/{id}
   */
  getMatchById: async (id: number | string): Promise<MatchResponse> => {
    const response = await apiClient.get<ApiResponse<MatchResponse>>(
      API_ENDPOINTS.MATCHES.DETAIL(id)
    );
    return response.data.result;
  },

  /**
   * Get all match results for current candidate
   * Endpoint: GET /api/matches/me
   */
  getMyMatches: async (page = 1, size = 50): Promise<PageResponse<MatchResponse>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<MatchResponse>>>(
      API_ENDPOINTS.MATCHES.MY,
      { params: { page, size } }
    );
    return response.data.result;
  },

  /**
   * Delete a match result by ID
   * Endpoint: DELETE /api/matches/{id}
   */
  deleteMatch: async (id: number | string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.MATCHES.DETAIL(id));
  },

  /** N26: tin đang mở phù hợp nhất với CV (engine chấm, không gọi AI). GET /api/matches/recommend/jobs */
  recommendJobs: async (resumeId: number, limit = 5): Promise<Recommendation[]> => {
    const response = await apiClient.get<ApiResponse<Recommendation[]>>(API_ENDPOINTS.MATCHES.RECOMMEND_JOBS, { params: { resumeId, limit } });
    return response.data.result;
  },

  /** N26: ứng viên trong Kho phù hợp nhất với tin. GET /api/matches/recommend/candidates */
  recommendCandidates: async (jdId: number, limit = 8): Promise<Recommendation[]> => {
    const response = await apiClient.get<ApiResponse<Recommendation[]>>(API_ENDPOINTS.MATCHES.RECOMMEND_CANDIDATES, { params: { jdId, limit } });
    return response.data.result;
  },

  /**
   * N2: AI viết lại các dòng mô tả trong CV cho JD này (chỉ chủ CV). Gọi Gemini mỗi lần nên chỉ gọi khi người dùng bấm.
   * Endpoint: POST /api/matches/{id}/rewrite-suggestions
   */
  rewriteSuggestions: async (matchId: number | string, refresh = false): Promise<CvRewriteResponse> => {
    const response = await apiClient.post<ApiResponse<CvRewriteResponse>>(API_ENDPOINTS.MATCHES.REWRITE_SUGGESTIONS(matchId), null, {
      params: refresh ? { refresh: true } : undefined,
    });
    return response.data.result;
  },

  /**
   * What-If: điểm nếu ứng viên có thêm các skill (tên lấy từ JD). Chỉ engine tính, không gọi AI.
   * Endpoint: POST /api/matches/{id}/simulate
   */
  simulate: async (matchId: number | string, skills: string[]): Promise<SimulationResponse> => {
    const response = await apiClient.post<ApiResponse<SimulationResponse>>(
      API_ENDPOINTS.MATCHES.SIMULATE(matchId),
      { skills }
    );
    return response.data.result;
  },

  /**
   * Ghi đè danh sách skill ứng viên tự xác nhận. Điểm chính thức không đổi.
   * Endpoint: PUT /api/matches/{id}/claimed-skills
   */
  updateClaimedSkills: async (matchId: number | string, skills: string[]): Promise<SimulationResponse> => {
    const response = await apiClient.put<ApiResponse<SimulationResponse>>(
      API_ENDPOINTS.MATCHES.CLAIMED_SKILLS(matchId),
      { skills }
    );
    return response.data.result;
  },

  /**
   * N10: điểm qua từng phiên bản của CV (chuỗi chứa resumeId), nhóm theo JD
   * Endpoint: GET /api/matches/history?resumeId=
   */
  getScoreHistory: async (resumeId: number | string): Promise<ScoreHistoryResponse> => {
    const response = await apiClient.get<ApiResponse<ScoreHistoryResponse>>(API_ENDPOINTS.MATCHES.HISTORY, {
      params: { resumeId },
    });
    return response.data.result;
  },
};
