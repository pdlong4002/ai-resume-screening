import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { taskService } from '../services';
import type { TaskResponse } from '../types';

const TERMINAL_STATUSES = new Set(['DONE', 'FAILED']);

export const isTaskFinished = (task?: TaskResponse | null): boolean =>
  task != null && TERMINAL_STATUSES.has(task.status);

export interface UseTaskPollingOptions {
  intervalMs?: number;
  /** Gọi đúng một lần khi task chuyển sang DONE hoặc FAILED. */
  onFinished?: (task: TaskResponse) => void;
}

/**
 * Theo dõi một background task bằng React Query (G48), thay cho setInterval tự viết:
 * - Gọi lại mỗi `intervalMs` cho tới khi task DONE/FAILED rồi tự dừng.
 * - Tự hủy khi component unmount; lỗi mạng tạm thời không làm dừng polling.
 * Truyền `taskId = null` để tắt.
 */
export function useTaskPolling(taskId: number | null, options: UseTaskPollingOptions = {}) {
  const { intervalMs = 2500, onFinished } = options;
  const onFinishedRef = useRef(onFinished);
  const notifiedTaskRef = useRef<number | null>(null);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  return useQuery({
    queryKey: ['task', taskId],
    queryFn: async () => {
      const task = await taskService.getTaskById(taskId as number);
      if (isTaskFinished(task) && notifiedTaskRef.current !== task.id) {
        notifiedTaskRef.current = task.id;
        onFinishedRef.current?.(task);
      }
      return task;
    },
    enabled: taskId != null,
    refetchInterval: (query) => (isTaskFinished(query.state.data) ? false : intervalMs),
    refetchIntervalInBackground: true,
    retry: true,
    gcTime: 0,
  });
}

export default useTaskPolling;
