import { apiClient } from './apiClient';
import { API_ENDPOINTS, STORAGE_KEYS } from '../constants';
import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from '../types';

export const authService = {
  /**
   * Log in user with email & password
   * Endpoint: POST /api/auth/login
   */
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials
    );
    return response.data.result;
  },

  /**
   * Register a new user (CANDIDATE or RECRUITER)
   * Endpoint: POST /api/auth/register
   */
  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>(
      API_ENDPOINTS.AUTH.REGISTER,
      data
    );
    return response.data.result;
  },

  /**
   * Get current authenticated user profile
   * Endpoint: GET /api/auth/me
   */
  getMe: async (): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>(API_ENDPOINTS.AUTH.ME);
    return response.data.result;
  },

  /**
   * Revoke refresh token and log out on backend
   * Endpoint: POST /api/auth/logout
   */
  logout: async (): Promise<void> => {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    try {
      await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken });
    } catch {
      // Ignore network errors on logout
    }
  },
};
