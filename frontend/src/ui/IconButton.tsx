import React from 'react';
import { cn } from './cn';

export type IconButtonProps = Omit<React.ComponentProps<'button'>, 'children'> & {
  /** Bắt buộc: nút chỉ có icon thì trình đọc màn hình đọc nhãn này (aria-label + tooltip). */
  label: string;
  icon: React.ReactNode;
  variant?: 'ghost' | 'secondary';
  size?: 'sm' | 'md';
};

/** Nút chỉ có icon (U2a): đóng modal, thu gọn sidebar, menu. */
export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-control text-ink-soft transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'ghost' ? 'hover:bg-brand-100 hover:text-brand-800' : 'border border-line-strong bg-surface hover:bg-brand-50',
        size === 'sm' ? 'size-8' : 'size-10',
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}

export default IconButton;
