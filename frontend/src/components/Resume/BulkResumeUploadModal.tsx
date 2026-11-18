import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from 'lucide-react';
import { resumeService, taskService } from '../../services';
import { useLanguageStore } from '../../store';
import { Button, cn, IconButton, Modal } from '../../ui';

/** Backend giới hạn 10 lần upload CV mỗi phút cho mỗi người (rate limit resume.upload). */
export const MAX_BULK_FILES = 10;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const VALID_EXTENSIONS = ['.pdf', '.docx'];

type ItemStatus = 'queued' | 'uploading' | 'parsing' | 'done' | 'failed';

interface UploadItem {
  key: string;
  file: File;
  status: ItemStatus;
  error?: string;
}

export interface BulkResumeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Gọi khi lượt upload kết thúc, kèm số CV xử lý thành công (để trang tải lại danh sách). */
  onFinished: (succeeded: number) => void;
}

const errorMessage = (err: unknown): string => {
  const e = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
  return e.response?.data?.message || e.message || 'Upload failed';
};

/**
 * N13 (G92) / U6a: tải nhiều CV cùng lúc vào Kho ứng viên. Upload lần lượt (rate limit), chờ AI phân tích
 * song song; mỗi file có trạng thái riêng. Mọi thông báo nằm trong hộp thoại (toast bị nền của dialog che).
 */
export const BulkResumeUploadModal: React.FC<BulkResumeUploadModalProps> = ({ isOpen, onClose, onFinished }) => {
  const { t } = useLanguageStore();
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ ok: number; failed: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateItem = (key: string, patch: Partial<UploadItem>) =>
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const accepted: UploadItem[] = [];
    let rejected = 0;
    for (const file of Array.from(fileList)) {
      const validExt = VALID_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
      if (!validExt || file.size > MAX_FILE_BYTES) {
        rejected++;
        continue;
      }
      accepted.push({ key: `${file.name}-${file.size}-${file.lastModified}`, file, status: 'queued' });
    }
    const messages: string[] = [];
    if (rejected > 0) messages.push(t.bulkUpload.invalidFiles.replace('{count}', String(rejected)));

    setItems((prev) => {
      const existing = new Set(prev.map((it) => it.key));
      const merged = [...prev, ...accepted.filter((it) => !existing.has(it.key))];
      if (merged.length > MAX_BULK_FILES) {
        messages.push(t.bulkUpload.tooMany.replace('{max}', String(MAX_BULK_FILES)));
        return merged.slice(0, MAX_BULK_FILES);
      }
      return merged;
    });
    setNotice(messages.length > 0 ? messages.join(' ') : null);
  };

  const start = async () => {
    if (items.length === 0) return;
    setIsRunning(true);
    setNotice(null);

    // 1. Upload lần lượt (tôn trọng rate limit), mỗi file xong thì bắt đầu chờ phân tích ngay
    const parsing: Promise<boolean>[] = [];
    for (const item of items) {
      if (item.status === 'done') continue;
      updateItem(item.key, { status: 'uploading', error: undefined });
      try {
        const res = await resumeService.uploadResume(item.file);
        updateItem(item.key, { status: 'parsing' });
        parsing.push(
          taskService
            .pollUntilDone(res.taskId, 2000, 120000)
            .then((task) => {
              if (task.status === 'DONE') {
                updateItem(item.key, { status: 'done' });
                return true;
              }
              updateItem(item.key, { status: 'failed', error: task.errorMessage || t.bulkUpload.parseFailed });
              return false;
            })
            .catch((err: unknown) => {
              updateItem(item.key, { status: 'failed', error: errorMessage(err) });
              return false;
            }),
        );
      } catch (err: unknown) {
        updateItem(item.key, { status: 'failed', error: errorMessage(err) });
      }
    }

    // 2. Chờ mọi file phân tích xong
    const results = await Promise.all(parsing);
    const ok = results.filter(Boolean).length;
    setIsRunning(false);
    setSummary({ ok, failed: items.length - ok });
    onFinished(ok);
  };

  const close = () => {
    if (isRunning) return;
    setItems([]);
    setSummary(null);
    setNotice(null);
    onClose();
  };

  const statusLabel: Record<ItemStatus, string> = {
    queued: t.bulkUpload.statusQueued,
    uploading: t.bulkUpload.statusUploading,
    parsing: t.bulkUpload.statusParsing,
    done: t.bulkUpload.statusDone,
    failed: t.bulkUpload.statusFailed,
  };
  const doneCount = items.filter((it) => it.status === 'done').length;
  const finished = summary !== null;

  return (
    <Modal
      open={isOpen}
      onClose={close}
      title={t.bulkUpload.title}
      description={t.bulkUpload.subtitle.replace('{max}', String(MAX_BULK_FILES))}
      size="lg"
      closeOnBackdrop={!isRunning}
      footer={
        <>
          {items.length > 0 && (
            <span className="mr-auto text-xs text-muted" aria-live="polite">
              {t.bulkUpload.progress.replace('{done}', String(doneCount)).replace('{total}', String(items.length))}
            </span>
          )}
          <Button variant="secondary" onClick={close} disabled={isRunning}>
            {finished ? t.bulkUpload.close : t.bulkUpload.cancel}
          </Button>
          {!finished && (
            <Button onClick={start} disabled={items.length === 0} loading={isRunning}>
              {t.bulkUpload.start.replace('{count}', String(items.length))}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!isRunning && !finished && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={cn(
              'flex w-full cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed px-6 py-8 text-center transition-colors',
              isDragging ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-surface-muted hover:border-brand-300',
            )}
          >
            <span className="flex size-11 items-center justify-center rounded-card bg-brand-100 text-brand-700" aria-hidden="true">
              <UploadCloud className="size-5" />
            </span>
            <span className="text-sm font-bold text-ink">{t.bulkUpload.dropText}</span>
            <span className="text-xs text-muted">{t.bulkUpload.dropSubtext}</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {notice && (
          <div role="alert" className="flex items-start gap-2.5 rounded-control border border-warning-700/20 bg-warning-50 p-3 text-sm text-warning-700">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {summary && (
          <div
            role="status"
            className={cn(
              'flex items-start gap-2.5 rounded-control border p-3 text-sm',
              summary.failed === 0 ? 'border-line bg-brand-50 text-brand-900' : 'border-warning-700/20 bg-warning-50 text-warning-700',
            )}
          >
            {summary.failed === 0 ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {summary.failed === 0
                ? t.bulkUpload.allDone.replace('{count}', String(summary.ok))
                : t.bulkUpload.someFailed.replace('{ok}', String(summary.ok)).replace('{failed}', String(summary.failed))}
            </span>
          </div>
        )}

        {items.length > 0 && (
          <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-card border border-line" aria-live="polite">
            {items.map((it) => (
              <li key={it.key} className="flex items-center gap-3 px-3.5 py-2.5">
                <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{it.file.name}</p>
                  {it.error ? (
                    <p className="truncate text-xs text-danger-700" title={it.error}>
                      {it.error}
                    </p>
                  ) : (
                    <p className="text-xs text-muted">{(it.file.size / 1024).toFixed(0)} KB</p>
                  )}
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 text-xs font-semibold',
                    it.status === 'done' ? 'text-brand-700' : it.status === 'failed' ? 'text-danger-700' : 'text-muted',
                  )}
                >
                  {(it.status === 'uploading' || it.status === 'parsing') && (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {it.status === 'done' && <CheckCircle2 className="size-3.5" aria-hidden="true" />}
                  {it.status === 'failed' && <AlertCircle className="size-3.5" aria-hidden="true" />}
                  {statusLabel[it.status]}
                </span>
                {!isRunning && !finished && (
                  <IconButton
                    label={t.bulkUpload.remove}
                    icon={<X className="size-3.5" aria-hidden="true" />}
                    size="sm"
                    onClick={() => setItems((prev) => prev.filter((x) => x.key !== it.key))}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
};

export default BulkResumeUploadModal;
