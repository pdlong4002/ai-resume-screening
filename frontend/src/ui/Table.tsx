import React from 'react';
import { cn } from './cn';

/**
 * Bảng (U2b): khung trắng có viền, tự cuộn ngang khi hẹp (mobile) thay vì làm vỡ trang.
 * Dùng thẻ table thật để trình đọc màn hình đọc đúng hàng/cột.
 */
export function Table({ className, containerClassName, ...rest }: React.ComponentProps<'table'> & { containerClassName?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-card border border-line bg-surface', containerClassName)}>
      <table className={cn('w-full border-collapse text-sm', className)} {...rest} />
    </div>
  );
}

export function THead({ className, ...rest }: React.ComponentProps<'thead'>) {
  return <thead className={cn('bg-surface-muted text-left text-xs font-bold text-muted', className)} {...rest} />;
}

export function TBody({ className, ...rest }: React.ComponentProps<'tbody'>) {
  return <tbody className={cn('[&>tr:last-child>td]:border-b-0', className)} {...rest} />;
}

export function TR({ className, selected, ...rest }: React.ComponentProps<'tr'> & { selected?: boolean }) {
  return (
    <tr
      aria-selected={selected || undefined}
      className={cn('transition-colors hover:bg-brand-50', selected && 'bg-brand-50', className)}
      {...rest}
    />
  );
}

export function TH({ className, scope = 'col', ...rest }: React.ComponentProps<'th'>) {
  return <th scope={scope} className={cn('border-b border-line px-4 py-3 font-bold', className)} {...rest} />;
}

export function TD({ className, ...rest }: React.ComponentProps<'td'>) {
  return <td className={cn('border-b border-line px-4 py-3 align-middle text-ink', className)} {...rest} />;
}

export default Table;
