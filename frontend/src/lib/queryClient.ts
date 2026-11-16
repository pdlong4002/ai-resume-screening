import { QueryClient } from '@tanstack/react-query';

/**
 * QueryClient dùng chung cho toàn app (G48).
 * - retry 1 lần: lỗi 4xx (quyền, dữ liệu) thì thử lại nhiều lần cũng vô ích.
 * - Không tự refetch khi focus lại cửa sổ: tránh gọi API ngoài ý muốn trong lúc làm việc.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
