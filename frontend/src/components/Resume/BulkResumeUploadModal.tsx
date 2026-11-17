import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, taskService } from '../../services';
import { Portal } from '../../common';
import { useLanguageStore } from '../../store';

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
 * N13 (G92): tải nhiều CV cùng lúc vào Kho ứng viên. Upload lần lượt từng file (để không vượt rate limit),
 * rồi chờ AI phân tích song song; mỗi file có trạng thái riêng, file lỗi không làm hỏng các file khác.
 */
export const BulkResumeUploadModal: React.FC<BulkResumeUploadModalProps> = ({ isOpen, onClose, onFinished }) => {
  const { t } = useLanguageStore();
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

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
    if (rejected > 0) toast.error(t.bulkUpload.invalidFiles.replace('{count}', String(rejected)));

    setItems((prev) => {
      const existing = new Set(prev.map((it) => it.key));
      const merged = [...prev, ...accepted.filter((it) => !existing.has(it.key))];
      if (merged.length > MAX_BULK_FILES) {
        toast.error(t.bulkUpload.tooMany.replace('{max}', String(MAX_BULK_FILES)));
        return merged.slice(0, MAX_BULK_FILES);
      }
      return merged;
    });
  };

  const handleStart = async () => {
    if (items.length === 0) return;
    setIsRunning(true);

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
            })
        );
      } catch (err: unknown) {
        updateItem(item.key, { status: 'failed', error: errorMessage(err) });
      }
    }

    // 2. Chờ mọi file phân tích xong
    const results = await Promise.all(parsing);
    const succeeded = results.filter(Boolean).length;
    const failed = items.length - succeeded;
    setIsRunning(false);
    setIsFinished(true);

    if (failed === 0) {
      toast.success(t.bulkUpload.allDone.replace('{count}', String(succeeded)));
    } else {
      toast.warning(
        t.bulkUpload.someFailed.replace('{ok}', String(succeeded)).replace('{failed}', String(failed))
      );
    }
    onFinished(succeeded);
  };

  const handleClose = () => {
    if (isRunning) return;
    setItems([]);
    setIsFinished(false);
    onClose();
  };

  const statusLabel = (status: ItemStatus) =>
    ({
      queued: t.bulkUpload.statusQueued,
      uploading: t.bulkUpload.statusUploading,
      parsing: t.bulkUpload.statusParsing,
      done: t.bulkUpload.statusDone,
      failed: t.bulkUpload.statusFailed,
    })[status];

  const doneCount = items.filter((it) => it.status === 'done').length;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="absolute inset-0" onClick={handleClose} />

        <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 z-10 space-y-4 animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">{t.bulkUpload.title}</h3>
              <p className="text-xs text-slate-500">
                {t.bulkUpload.subtitle.replace('{max}', String(MAX_BULK_FILES))}
              </p>
            </div>
            <button
              onClick={handleClose}
              disabled={isRunning}
              aria-label={t.bulkUpload.close}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drop zone (ẩn khi đang chạy hoặc đã xong) */}
          {!isRunning && !isFinished && (
            <div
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
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-200 hover:border-emerald-400 bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx"
                multiple
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#184e36] flex items-center justify-center mx-auto mb-2.5">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-800">{t.bulkUpload.dropText}</p>
              <p className="text-[11px] text-slate-400 mt-1">{t.bulkUpload.dropSubtext}</p>
            </div>
          )}

          {/* File list with per-file status */}
          {items.length > 0 && (
            <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200" aria-live="polite">
              {items.map((it) => (
                <li key={it.key} className="flex items-center gap-3 px-3 py-2">
                  <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800 truncate">{it.file.name}</p>
                    {it.error ? (
                      <p className="text-[11px] text-rose-600 truncate" title={it.error}>{it.error}</p>
                    ) : (
                      <p className="text-[11px] text-slate-400">{(it.file.size / 1024).toFixed(0)} KB</p>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                      it.status === 'done'
                        ? 'text-emerald-700'
                        : it.status === 'failed'
                        ? 'text-rose-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {(it.status === 'uploading' || it.status === 'parsing') && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {it.status === 'done' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {it.status === 'failed' && <AlertCircle className="w-3.5 h-3.5" />}
                    {statusLabel(it.status)}
                  </span>
                  {!isRunning && !isFinished && (
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.key !== it.key))}
                      aria-label={t.bulkUpload.remove}
                      className="p-1 text-slate-300 hover:text-rose-600 rounded-md"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-2.5 pt-1">
            <span className="text-[11px] text-slate-500">
              {items.length > 0 &&
                t.bulkUpload.progress
                  .replace('{done}', String(doneCount))
                  .replace('{total}', String(items.length))}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                disabled={isRunning}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all disabled:opacity-50"
              >
                {isFinished ? t.bulkUpload.close : t.bulkUpload.cancel}
              </button>
              {!isFinished && (
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={items.length === 0 || isRunning}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#184e36] hover:bg-[#123e2b] shadow-sm rounded-full transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRunning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t.bulkUpload.start.replace('{count}', String(items.length))}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
};

export default BulkResumeUploadModal;
