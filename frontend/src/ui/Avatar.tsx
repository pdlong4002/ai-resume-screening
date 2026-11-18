import { useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { cn } from './cn';

export type AvatarProps = {
  /** Họ tên; ảnh đại diện lấy chữ cái đầu của từ đầu và từ cuối ("Nguyễn Văn An" → "NA"). */
  name?: string | null;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const SIZES = {
  sm: 'size-8 text-xs',
  md: 'size-9 text-sm',
  lg: 'size-14 text-xl',
};

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
};

/** Ảnh đại diện tròn (U2b). Tên đã hiện bên cạnh nên avatar chỉ để trang trí (aria-hidden). */
export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const text = name ? initials(name) : '';
  // N14: ảnh lỗi / không có quyền xem -> quay về chữ cái đầu (nhớ theo src để đổi ảnh thì thử lại)
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-700 font-bold text-white',
        SIZES[size],
        className,
      )}
    >
      {showImage ? (
        <img src={src ?? undefined} alt="" className="size-full object-cover" onError={() => setFailedSrc(src ?? null)} />
      ) : text ? (
        text
      ) : (
        <UserIcon className="size-1/2" />
      )}
    </span>
  );
}

export default Avatar;
