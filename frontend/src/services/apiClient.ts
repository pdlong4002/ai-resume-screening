import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import { useAuthStore } from '../store';
import { API_CONFIG, API_ENDPOINTS, STORAGE_KEYS } from '../constants';
import type { ApiResponse, AuthResponse } from '../types';

/** Khớp ErrorCode.AI_QUOTA_EXHAUSTED ở backend. */
const AI_QUOTA_EXHAUSTED_CODE = 1026;

// ============================================================================
// 1. AXIOS INSTANCE INITIALIZATION
// ============================================================================
const axiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const apiClient = axiosInstance;

// ============================================================================
// 2. REQUEST INTERCEPTOR: Attach Bearer Token automatically
// ============================================================================
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token =
      useAuthStore.getState().accessToken ||
      localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ============================================================================
// 3. RESPONSE INTERCEPTOR: Handle 401 with Failed Request Queue
// ============================================================================
let isRefreshing = false;

interface QueueItem {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}
let failedQueue: QueueItem[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((item) => {
    if (error) {
      item.reject(error);
    } else if (token) {
      item.resolve(token);
    }
  });
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (!error.response) {
      return Promise.reject(error);
    }

    // N22: Gemini hết lượt miễn phí trong ngày (mã 1026): báo một lần, rõ ràng, ở mọi màn hình
    if (error.response.status === 429 && error.response.data?.code === AI_QUOTA_EXHAUSTED_CODE) {
      toast.error(error.response.data.message, { id: 'ai-quota', duration: 10_000 });
    }

    const { status } = error.response;

    if (status === 401 && !originalRequest._retry) {
      // Do not attempt refresh on auth entry endpoints
      const url = originalRequest.url || '';
      if (
        url.includes(API_ENDPOINTS.AUTH.LOGIN) ||
        url.includes(API_ENDPOINTS.AUTH.REGISTER) ||
        url.includes(API_ENDPOINTS.AUTH.REFRESH) ||
        url.includes(API_ENDPOINTS.AUTH.GOOGLE)
      ) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      // If another refresh request is already underway, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (newToken: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              resolve(axiosInstance(originalRequest));
            },
            reject: (err) => reject(err),
          });
        });
      }

      isRefreshing = true;
      const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

      if (!refreshToken) {
        isRefreshing = false;
        useAuthStore.getState().logout();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      try {
        // Direct axios call to avoid interceptor loop
        const response = await axios.post<ApiResponse<AuthResponse>>(
          `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
          { refreshToken }
        );

        const newAuth = response.data?.result;
        const newAccessToken = newAuth?.accessToken;
        const newRefreshToken = newAuth?.refreshToken;

        if (!newAccessToken) {
          throw new Error('Refresh token response missing access token');
        }

        useAuthStore.getState().setTokens(newAccessToken, newRefreshToken);
        processQueue(null, newAccessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        useAuthStore.getState().logout();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
