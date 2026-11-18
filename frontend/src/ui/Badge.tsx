import React from 'react';
import { cn } from './cn';

export type BadgeTone = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONES: Record<BadgeTone, string> = {
  brand: 'bg-brand-200 text-brand-900',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-700',
  info: 'bg-info-50 text-info-700',
  neutral: 'bg-brand-50 text-ink-soft border border-line',
};

export type BadgeProps = React.ComponentProps<'span'> & {
  tone?: BadgeTone;
  /** Chấm tròn phía trước, dùng cho trạng thái đang chạy. */
  dot?: boolean;
};

/** Nhãn trạng thái dạng viên thuốc (U2b): Sẵn sàng, Đang xử lý, Lỗi… Màu chữ/nền đạt tương phản 4.5:1. */
export function Badge({ tone = 'neutral', dot = false, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export default Badge;
