import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn';
import { IconButton } from './IconButton';
import { useLanguageStore } from '../store';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export type DialogBaseProps = {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** Nút hành động ở chân (Hủy / Lưu…). */
  footer?: React.ReactNode;
  /** Bấm ra nền tối thì đóng (mặc định có). Tắt khi đang có thay đổi chưa lưu. */
  closeOnBackdrop?: boolean;
  className?: string;
};

/**
 * Lõi dùng chung cho Modal và Drawer: thẻ <dialog> gốc mở bằng showModal(), nên trình duyệt tự
 * khóa focus bên trong, chặn tương tác nền phía sau và đóng bằng Esc. Đóng thì focus quay về nút đã mở.
 */
function useNativeDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const onCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    // Esc: để React quyết định đóng (giữ state đồng bộ) thay vì trình duyệt tự đóng
    e.preventDefault();
    onClose();
  };

  return { ref, onCancel };
}

function DialogHeader({ titleId, descId, title, description, onClose }: {
  titleId: string;
  descId: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
}) {
  const { t } = useLanguageStore();
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id={titleId} className="text-lg font-bold text-ink">
          {title}
        </h2>
        {description && (
          <p id={descId} className="text-sm text-muted">
            {description}
          </p>
        )}
      </div>
      <IconButton label={t.ui.close} icon={<X className="size-5" aria-hidden="true" />} size="sm" onClick={onClose} />
    </div>
  );
}

/** Hộp thoại giữa màn hình (U2b). */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  className,
}: DialogBaseProps & { size?: ModalSize }) {
  const { ref, onCancel } = useNativeDialog(open, onClose);
  const titleId = useId();
  const descId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={onCancel}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-card border border-line bg-surface p-0 text-ink shadow-popover',
        'backdrop:bg-brand-900/40',
        SIZES[size],
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100vh-4rem)] flex-col">
          <DialogHeader titleId={titleId} descId={descId} title={title} description={description} onClose={onClose} />
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <div className="flex flex-wrap items-center justify-end gap-2 rounded-b-card border-t border-line bg-surface-muted px-5 py-3">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl';

const DRAWER_SIZES: Record<DrawerSize, string> = {
  sm: 'max-w-xs',
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/**
 * Ngăn kéo trượt từ cạnh phải (U2b): xem chi tiết ứng viên, CV… mà vẫn giữ ngữ cảnh trang.
 * `side="left"`: menu điều hướng trên mobile (U3).
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'lg',
  side = 'right',
  closeOnBackdrop = true,
  className,
}: DialogBaseProps & { size?: DrawerSize; side?: 'left' | 'right' }) {
  const { ref, onCancel } = useNativeDialog(open, onClose);
  const titleId = useId();
  const descId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={onCancel}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'my-0 h-full max-h-none w-full border-line bg-surface p-0 text-ink shadow-popover',
        side === 'right' ? 'ml-auto mr-0 border-l' : 'ml-0 mr-auto border-r',
        'backdrop:bg-brand-900/40',
        DRAWER_SIZES[size],
        className,
      )}
    >
      {open && (
        <div className="flex h-full flex-col">
          <DialogHeader titleId={titleId} descId={descId} title={title} description={description} onClose={onClose} />
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-muted px-5 py-3">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

export default Modal;
