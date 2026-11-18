import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';
import { Field } from './Field';
import { controlClass, describedBy } from './controlStyles';

export type SelectOption = { value: string; label: React.ReactNode; disabled?: boolean };

export type SelectProps = Omit<React.ComponentProps<'select'>, 'children'> & {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  options: SelectOption[];
  /** Dòng đầu không chọn gì, ví dụ "Tất cả". */
  placeholder?: string;
  containerClassName?: string;
};

/** Select gốc của trình duyệt (bàn phím, mobile chạy sẵn), chỉ đổi giao diện (U2a). */
export function Select({
  label,
  hint,
  error,
  options,
  placeholder,
  containerClassName,
  className,
  id,
  required,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <Field id={selectId} label={label} hint={hint} error={error} required={required} className={containerClassName}>
      <div className="relative">
        <select
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(selectId, error, hint)}
          className={cn(controlClass(Boolean(error)), 'h-10 cursor-pointer appearance-none pl-3 pr-9', className)}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      </div>
    </Field>
  );
}

export default Select;
