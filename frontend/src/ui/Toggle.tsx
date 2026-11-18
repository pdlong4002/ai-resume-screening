import React from 'react';
import { cn } from './cn';

export type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Nhãn hiện bên cạnh công tắc. Không có nhãn hiển thị thì bắt buộc truyền `ariaLabel`. */
  label?: React.ReactNode;
  ariaLabel?: string;
  description?: React.ReactNode;
  disabled?: boolean;
  className?: string;
};

/** Công tắc bật/tắt (U2a), role="switch", bấm hoặc Space/Enter đều đổi trạng thái. */
export function Toggle({ checked, onChange, label, ariaLabel, description, disabled, className }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ? undefined : ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'group inline-flex cursor-pointer items-center gap-3 rounded-control text-left',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors',
          checked ? 'bg-brand-700' : 'bg-line-strong group-hover:bg-brand-300',
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full bg-white shadow-card transition-transform',
            checked ? 'translate-x-4' : 'translate-x-0',
          )}
        />
      </span>
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="text-sm font-semibold text-ink">{label}</span>}
          {description && <span className="text-xs text-muted">{description}</span>}
        </span>
      )}
    </button>
  );
}

export default Toggle;
