import React, { useRef } from 'react';
import { cn } from './cn';

export type TabItem<T extends string> = {
  id: T;
  label: React.ReactNode;
  /** Số đếm hiện sau nhãn, ví dụ "Đã chọn · 6". */
  count?: number;
  disabled?: boolean;
};

export type TabsProps<T extends string> = {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Nhãn cho trình đọc màn hình, ví dụ "Lọc theo quyết định". */
  ariaLabel: string;
  /** Tiền tố id để TabPanel trỏ về (aria-controls / aria-labelledby). */
  idPrefix?: string;
  className?: string;
};

const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
const panelId = (prefix: string, id: string) => `${prefix}-panel-${id}`;

/**
 * Tabs dạng nút phân đoạn (U2b). Mũi tên trái/phải, Home/End chuyển tab (chuẩn WAI-ARIA),
 * chỉ tab đang chọn nằm trong thứ tự Tab của bàn phím.
 */
export function Tabs<T extends string>({ items, value, onChange, ariaLabel, idPrefix = 'tabs', className }: TabsProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = items.filter((i) => !i.disabled);

  const move = (current: T, delta: number | 'first' | 'last') => {
    const idx = enabled.findIndex((i) => i.id === current);
    const next =
      delta === 'first' ? 0 : delta === 'last' ? enabled.length - 1 : (idx + delta + enabled.length) % enabled.length;
    const target = enabled[next];
    if (!target) return;
    onChange(target.id);
    refs.current[items.findIndex((i) => i.id === target.id)]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent, id: T) => {
    const keys: Record<string, number | 'first' | 'last'> = { ArrowRight: 1, ArrowLeft: -1, Home: 'first', End: 'last' };
    if (e.key in keys) {
      e.preventDefault();
      move(id, keys[e.key]);
    }
  };

  return (
    <div role="tablist" aria-label={ariaLabel} className={cn('inline-flex flex-wrap gap-1 rounded-card bg-brand-100 p-1', className)}>
      {items.map((item, i) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={tabId(idPrefix, item.id)}
            aria-selected={selected}
            aria-controls={panelId(idPrefix, item.id)}
            tabIndex={selected ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, item.id)}
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control px-3.5 text-sm transition-colors',
              'disabled:cursor-not-allowed disabled:opacity-50',
              selected ? 'bg-surface font-bold text-ink shadow-card' : 'font-semibold text-ink-soft hover:text-ink',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={cn('tabular-nums', selected ? 'text-muted' : 'text-muted/80')}>· {item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type TabPanelProps = React.ComponentProps<'div'> & { tab: string; idPrefix?: string };

/** Vùng nội dung của một tab; chỉ render panel của tab đang chọn. */
export function TabPanel({ tab, idPrefix = 'tabs', className, ...rest }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      id={panelId(idPrefix, tab)}
      aria-labelledby={tabId(idPrefix, tab)}
      tabIndex={0}
      className={cn('focus-visible:outline-offset-4', className)}
      {...rest}
    />
  );
}

export default Tabs;
