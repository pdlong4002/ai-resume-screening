import React from 'react';
import { cn } from './cn';

export type EmptyStateProps = {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Hành động gợi ý, ví dụ nút "Tải CV đầu tiên". */
  action?: React.ReactNode;
  className?: string;
};

/** Trạng thái trống (U2b): luôn nói rõ vì sao trống và bước tiếp theo là gì. */
export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line-strong bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      {icon && (
        <div className="flex size-12 items-center justify-center rounded-card bg-brand-100 text-brand-700" aria-hidden="true">
          {icon}
        </div>
      )}
      <div className="flex max-w-md flex-col gap-1">
        <p className="text-base font-bold text-ink">{title}</p>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export default EmptyState;
