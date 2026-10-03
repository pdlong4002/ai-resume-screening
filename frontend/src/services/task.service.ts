import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type { ApiResponse, TaskResponse } from '../types';

export const taskService = {
  /**
   * Get task status by ID
   * Endpoint: GET /api/tasks/{id}
   */
  getTaskById: async (id: number | string): Promise<TaskResponse> => {
    const response = await apiClient.get<ApiResponse<TaskResponse>>(
      API_ENDPOINTS.TASKS.STATUS(id)
    );
    return response.data.result;
  },

  /**
   * Polls background task until DONE, FAILED or max timeout reached
   */
  pollUntilDone: async (
    taskId: number | string,
    intervalMs: number = 1500,
    maxWaitMs: number = 60000
  ): Promise<TaskResponse> => {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
      const task = await taskService.getTaskById(taskId);
      if (task.status === 'DONE' || task.status === 'FAILED') {
        return task;
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error('Task processing timed out. Please refresh to check status.');
  },
};
