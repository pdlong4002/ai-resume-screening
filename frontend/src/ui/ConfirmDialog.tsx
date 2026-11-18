import React from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { useLanguageStore } from '../store';

export type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: React.ReactNode;
  message?: React.ReactNode;
  confirmLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
  /** Hành động không hoàn tác được (xóa) thì dùng nút đỏ. */
  danger?: boolean;
  loading?: boolean;
};

/** Hộp xác nhận (U2b): "Xóa CV này?" … Không đóng bằng bấm nền khi đang xử lý. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  loading = false,
}: ConfirmDialogProps) {
  const { t } = useLanguageStore();
  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onClose}
      title={title}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel ?? t.ui.cancel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel ?? t.ui.confirm}
          </Button>
        </>
      }
    >
      {message && <div className="text-sm leading-relaxed text-ink-soft">{message}</div>}
    </Modal>
  );
}

export default ConfirmDialog;
