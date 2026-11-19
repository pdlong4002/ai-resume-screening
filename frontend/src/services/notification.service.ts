import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type { ApiResponse, NotificationResponse, PageResponse } from '../types';

/** N5: thông báo in-app của người đang đăng nhập. */
export const notificationService = {
  /** Endpoint: GET /api/notifications?page=&size= (mới nhất trước) */
  getMyNotifications: async (page = 1, size = 10): Promise<PageResponse<NotificationResponse>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<NotificationResponse>>>(
      API_ENDPOINTS.NOTIFICATIONS.BASE,
      { params: { page, size } }
    );
    return response.data.result;
  },

  /** Endpoint: GET /api/notifications/unread-count */
  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get<ApiResponse<{ count: number }>>(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
    return response.data.result.count;
  },

  /** Endpoint: PATCH /api/notifications/{id}/read */
  markRead: async (id: number): Promise<NotificationResponse> => {
    const response = await apiClient.patch<ApiResponse<NotificationResponse>>(API_ENDPOINTS.NOTIFICATIONS.READ(id));
    return response.data.result;
  },

  /** Endpoint: PATCH /api/notifications/read-all */
  markAllRead: async (): Promise<number> => {
    const response = await apiClient.patch<ApiResponse<{ updated: number }>>(API_ENDPOINTS.NOTIFICATIONS.READ_ALL);
    return response.data.result.updated;
  },
};
