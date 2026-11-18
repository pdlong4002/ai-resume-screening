import type React from 'react';
import { cn } from './cn';

/** Class chung cho ô nhập (Input, Textarea, Select). */
export const controlClass = (invalid: boolean): string =>
  cn(
    'w-full rounded-control border bg-surface text-sm text-ink transition-colors',
    'placeholder:text-muted/70 focus:outline-none focus:ring-2',
    'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted',
    invalid
      ? 'border-danger-600 focus:border-danger-600 focus:ring-danger-50'
      : 'border-line-strong hover:border-brand-300 focus:border-brand-500 focus:ring-brand-200',
  );

/** id của đoạn mô tả (lỗi ưu tiên hơn gợi ý) để gán vào aria-describedby của control. */
export const describedBy = (id: string, error?: React.ReactNode, hint?: React.ReactNode): string | undefined =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;
