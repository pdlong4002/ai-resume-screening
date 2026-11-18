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
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-700 font-bold text-white',
        SIZES[size],
        className,
      )}
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : text ? (
        text
      ) : (
        <UserIcon className="size-1/2" />
      )}
    </span>
  );
}

export default Avatar;
