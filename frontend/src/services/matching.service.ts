import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type { ApiResponse, MatchRequest, MatchResponse } from '../types';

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
  getMyMatches: async (): Promise<MatchResponse[]> => {
    const response = await apiClient.get<ApiResponse<MatchResponse[]>>(
      API_ENDPOINTS.MATCHES.MY
    );
    return response.data.result || [];
  },

  /**
   * Delete a match result by ID
   * Endpoint: DELETE /api/matches/{id}
   */
  deleteMatch: async (id: number | string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.MATCHES.DETAIL(id));
  },
};
