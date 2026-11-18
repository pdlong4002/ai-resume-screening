import React, { useId } from 'react';
import { cn } from './cn';
import { Field } from './Field';
import { controlClass, describedBy } from './controlStyles';

export type InputProps = React.ComponentProps<'input'> & {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  /** Icon trang trí bên trái (aria-hidden). */
  leftIcon?: React.ReactNode;
  /** Phần tử bên phải, ví dụ nút hiện/ẩn mật khẩu. */
  rightSlot?: React.ReactNode;
  containerClassName?: string;
};

/** Ô nhập (U2a). Dùng được trực tiếp với react-hook-form: `<Input {...register('email')} />`. */
export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  containerClassName,
  className,
  id,
  required,
  ...rest
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required} className={containerClassName}>
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, error, hint)}
          className={cn(controlClass(Boolean(error)), 'h-10 px-3', leftIcon && 'pl-9', rightSlot && 'pr-11', className)}
          {...rest}
        />
        {rightSlot && <span className="absolute inset-y-0 right-0 flex items-center pr-1">{rightSlot}</span>}
      </div>
    </Field>
  );
}

export default Input;
