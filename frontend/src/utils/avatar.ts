import { API_CONFIG, STORAGE_KEYS } from '../constants';
import { useAuthStore } from '../store';

/**
 * N14: biến URL ảnh đại diện backend trả về (dạng {@code /api/users/{id}/avatar?v=...}) thành src cho thẻ img.
 * Ảnh có kiểm tra quyền nên gắn access token qua tham số {@code token}, giống cách mở file CV.
 */
export const avatarSrc = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  const token = useAuthStore.getState().accessToken || localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  const path = url.replace(/^\/api(?=\/)/, '');
  const full = `${API_CONFIG.BASE_URL}${path}`;
  return token ? `${full}${full.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}` : full;
};

/** N14: kiểm tra phía trình duyệt trước khi tải (backend vẫn kiểm tra lại theo nội dung file). */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp';
