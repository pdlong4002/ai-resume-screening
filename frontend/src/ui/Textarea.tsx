import React, { useId } from 'react';
import { cn } from './cn';
import { Field } from './Field';
import { controlClass, describedBy } from './controlStyles';

export type TextareaProps = React.ComponentProps<'textarea'> & {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  containerClassName?: string;
};

/** Ô nhập nhiều dòng (U2a). */
export function Textarea({ label, hint, error, containerClassName, className, id, required, rows = 4, ...rest }: TextareaProps) {
  const autoId = useId();
  const textareaId = id ?? autoId;

  return (
    <Field id={textareaId} label={label} hint={hint} error={error} required={required} className={containerClassName}>
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(textareaId, error, hint)}
        className={cn(controlClass(Boolean(error)), 'resize-y px-3 py-2 leading-relaxed', className)}
        {...rest}
      />
    </Field>
  );
}

export default Textarea;
