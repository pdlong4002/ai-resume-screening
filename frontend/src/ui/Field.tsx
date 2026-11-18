import React from 'react';
import { cn } from './cn';

export type FieldProps = {
  /** id của control bên trong, để nhãn bấm vào được và lỗi được đọc kèm. */
  id: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** Khung nhãn + control + gợi ý/lỗi (U2a). Input/Textarea/Select dùng sẵn; control tự làm thì bọc bằng Field. */
export function Field({ id, label, hint, error, required, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
          {required && (
            <span className="text-danger-600" aria-hidden="true">
              {' '}*
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-semibold text-danger-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default Field;
