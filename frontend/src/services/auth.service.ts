import { apiClient } from './apiClient';
import { API_ENDPOINTS, STORAGE_KEYS } from '../constants';
import type {
  ApiResponse,
  AuthOptions,
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  Role,
  UpdateProfileRequest,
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

  /** N7: GET /api/auth/options */
  getOptions: async (): Promise<AuthOptions> => {
    const response = await apiClient.get<ApiResponse<AuthOptions>>(API_ENDPOINTS.AUTH.OPTIONS);
    return response.data.result;
  },

  /** N7a: POST /api/auth/forgot-password (trả lời giống nhau dù email có tài khoản hay không) */
  forgotPassword: async (email: string): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  },

  /** N7a: POST /api/auth/reset-password */
  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token, newPassword });
  },

  /** N7c: POST /api/auth/google (role chỉ dùng khi tạo tài khoản mới) */
  loginWithGoogle: async (idToken: string, role?: Role): Promise<AuthResponse> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>(API_ENDPOINTS.AUTH.GOOGLE, { idToken, role });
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

  /**
   * Update authenticated user profile
   * Endpoint: PUT /api/auth/profile
   */
  updateProfile: async (data: UpdateProfileRequest): Promise<User> => {
    const response = await apiClient.put<ApiResponse<User>>(
      API_ENDPOINTS.AUTH.UPDATE_PROFILE,
      data
    );
    return response.data.result;
  },

  /**
   * N14: tải / đổi ảnh đại diện. Endpoint: POST /api/users/me/avatar (multipart "file")
   */
  uploadAvatar: async (file: File): Promise<User> => {
    const form = new FormData();
    form.append('file', file);
    const response = await apiClient.post<ApiResponse<User>>('/users/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.result;
  },

  /**
   * N14: xóa ảnh đại diện. Endpoint: DELETE /api/users/me/avatar
   */
  removeAvatar: async (): Promise<User> => {
    const response = await apiClient.delete<ApiResponse<User>>('/users/me/avatar');
    return response.data.result;
  },

  /**
   * Change user password
   * Endpoint: PUT /api/auth/change-password
   */
  changePassword: async (data: ChangePasswordRequest): Promise<void> => {
    await apiClient.put<ApiResponse<void>>(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      data
    );
  },
};
