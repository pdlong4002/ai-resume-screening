import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, UploadCloud, X } from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, taskService } from '../../services';
import { TOAST_MESSAGES } from '../../constants';
import { useLanguageStore } from '../../store';
import type { ResumeResponse } from '../../types';
import { Button, cn, IconButton, Modal, Select } from '../../ui';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const VALID_EXTENSIONS = ['.pdf', '.docx'];

export interface ResumeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (resumeId: number) => void;
  /** N10: CV hiện có của ứng viên; nếu có thì cho chọn "đây là bản mới của CV ..." */
  existingResumes?: ResumeResponse[];
  /** Chọn sẵn bản cũ (nút "Tải bản mới" trên thẻ CV). */
  defaultPreviousResumeId?: number;
}

const errorMessage = (err: unknown, fallback: string) => {
  const e = err as { response?: { data?: { message?: string } }; message?: string };
  return e.response?.data?.message || e.message || fallback;
};

/**
 * Tải 1 CV lên (U6a). Lỗi hiện ngay trong hộp thoại (toast lúc dialog đang mở bị nền che);
 * thành công thì đóng rồi mới toast. Trang gọi nên đặt `key` để mở lại là trạng thái mới.
 */
export const ResumeUploadModal: React.FC<ResumeUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  existingResumes,
  defaultPreviousResumeId,
}) => {
  const { t } = useLanguageStore();
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previousResumeId, setPreviousResumeId] = useState<number | undefined>(defaultPreviousResumeId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chỉ CV của chính ứng viên đã xử lý xong mới làm bản cũ được (CV trong screening của recruiter thì không)
  const versionCandidates = (existingResumes ?? []).filter((r) => r.status === 'READY' && !r.screeningId);

  const pickFile = (selected: File | undefined) => {
    if (!selected) return;
    const validExt = VALID_EXTENSIONS.some((ext) => selected.name.toLowerCase().endsWith(ext));
    if (!validExt || selected.size > MAX_FILE_BYTES) {
      setError(t.bulkUpload.invalidFiles.replace('{count}', '1'));
      return;
    }
    setError(null);
    setFile(selected);
  };

  const reset = () => {
    setFile(null);
    setStatusText('');
    setError(null);
    setPreviousResumeId(defaultPreviousResumeId);
  };

  const close = () => {
    if (isProcessing) return;
    reset();
    onClose();
  };

  const upload = async () => {
    if (!file) return;
    setError(null);
    setIsProcessing(true);
    setStatusText(t.uploadModal.uploading);
    try {
      const result = await resumeService.uploadResume(file, previousResumeId);
      setStatusText(t.uploadModal.parsing);
      const task = await taskService.pollUntilDone(result.taskId, 1500, 60000);
      if (task.status === 'FAILED') {
        setError(task.errorMessage || t.resumes.failedHint);
        setIsProcessing(false);
        return;
      }
      setIsProcessing(false);
      onSuccess(result.resumeId);
      reset();
      onClose();
      toast.success(TOAST_MESSAGES.UPLOAD_SUCCESS);
    } catch (err: unknown) {
      setError(errorMessage(err, t.resumes.failedHint));
      setIsProcessing(false);
      setStatusText('');
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={close}
      title={t.uploadModal.title}
      description={t.uploadModal.subtitle}
      closeOnBackdrop={!isProcessing}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={isProcessing}>
            {t.uploadModal.cancel}
          </Button>
          <Button onClick={upload} disabled={!file} loading={isProcessing}>
            {t.uploadModal.uploadAndParse}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!file && !isProcessing && (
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
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex w-full cursor-pointer flex-col items-center gap-2.5 rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors',
              isDragging ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-surface-muted hover:border-brand-300',
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-card bg-brand-100 text-brand-700" aria-hidden="true">
              <UploadCloud className="size-6" />
            </span>
            <span className="text-sm font-bold text-ink">{t.uploadModal.dragDropText}</span>
            <span className="text-xs text-muted">{t.uploadModal.dragDropSubtext}</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => {
            pickFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {file && (
          <div className="flex items-center gap-3 rounded-card border border-line bg-brand-50 p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-200 text-brand-800" aria-hidden="true">
              <FileText className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{file.name}</p>
              <p className="text-xs text-muted">{isProcessing ? statusText : `${(file.size / 1024).toFixed(0)} KB`}</p>
            </div>
            {!isProcessing && (
              <IconButton
                label={t.uploadModal.change}
                icon={<X className="size-4" aria-hidden="true" />}
                size="sm"
                onClick={() => setFile(null)}
              />
            )}
          </div>
        )}

        {isProcessing && (
          <div className="flex flex-col gap-2" role="status" aria-live="polite">
            <div className="h-1.5 overflow-hidden rounded-full bg-brand-100">
              <div className="h-full w-1/2 rounded-full bg-brand-500 motion-safe:animate-pulse" />
            </div>
            <p className="text-xs text-muted">{t.uploadModal.normalizing}</p>
          </div>
        )}

        {/* N10: chọn bản cũ để theo dõi điểm qua các phiên bản */}
        {file && !isProcessing && versionCandidates.length > 0 && (
          <Select
            label={t.uploadModal.previousVersionLabel}
            value={previousResumeId ? String(previousResumeId) : ''}
            onChange={(e) => setPreviousResumeId(e.target.value ? Number(e.target.value) : undefined)}
            placeholder={t.uploadModal.previousVersionNone}
            options={versionCandidates.map((r) => ({
              value: String(r.id),
              label: r.parsedData?.fullName ? `${r.originalFilename} (${r.parsedData.fullName})` : r.originalFilename,
            }))}
            hint={previousResumeId ? t.uploadModal.previousVersionHint : undefined}
          />
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-control border border-danger-600/30 bg-danger-50 p-3 text-sm text-danger-700">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ResumeUploadModal;
