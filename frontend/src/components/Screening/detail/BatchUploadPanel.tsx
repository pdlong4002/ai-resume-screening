import React, { useId } from 'react';
import { FileText, Sparkles, UploadCloud, Users, X } from 'lucide-react';
import { useLanguageStore } from '../../../store';
import { Button, Card, CardBody, CardHeader, IconButton } from '../../../ui';

export interface BatchUploadPanelProps {
  uploadFiles: File[];
  setUploadFiles: React.Dispatch<React.SetStateAction<File[]>>;
  isUploading: boolean;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
  handleBatchUpload: () => void;
  setShowUploadZone: React.Dispatch<React.SetStateAction<boolean>>;
  setIsImportTalentModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /** Lỗi chọn file (quá 50 file…) hiện ngay dưới vùng chọn. */
  fileError?: string | null;
}

/** Khung tải CV hàng loạt vào phiên (G47, U6j): vùng chọn/kéo thả, danh sách file, lối tắt import từ Kho ứng viên. */
export const BatchUploadPanel: React.FC<BatchUploadPanelProps> = ({
  uploadFiles,
  setUploadFiles,
  isUploading,
  handleFileChange,
  removeFile,
  handleBatchUpload,
  setShowUploadZone,
  setIsImportTalentModalOpen,
  fileError,
}) => {
  const { t } = useLanguageStore();
  const inputId = useId();

  return (
    <Card className="border-brand-300">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <UploadCloud className="size-4 text-brand-700" aria-hidden="true" />
            {t.screeningDetail.uploadBatchTitle}
          </span>
        }
        description={t.screeningDetail.uploadBatchDesc}
        actions={
          <IconButton size="sm" label={t.ui.close} icon={<X className="size-4" aria-hidden="true" />} onClick={() => setShowUploadZone(false)} />
        }
      />
      <CardBody className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-control bg-brand-50 px-4 py-3 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <Sparkles className="size-4 shrink-0 text-brand-700" aria-hidden="true" />
            {t.importTalent.modalSubtitle}
          </span>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Users className="size-4" aria-hidden="true" />}
            onClick={() => {
              setShowUploadZone(false);
              setIsImportTalentModalOpen(true);
            }}
          >
            {t.screeningDetail.importFromTalentPool}
          </Button>
        </div>

        <label
          htmlFor={inputId}
          className="relative flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-surface-muted px-6 py-8 text-center transition-colors hover:border-brand-400 focus-within:border-brand-600"
        >
          <input
            id={inputId}
            type="file"
            multiple
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => {
              handleFileChange(e);
              // Cho phép chọn lại cùng file sau khi xóa khỏi danh sách
              e.target.value = '';
            }}
            disabled={isUploading}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          <UploadCloud className="size-8 text-muted" aria-hidden="true" />
          <span className="text-sm font-bold text-ink">{t.screeningDetail.clickOrDrag}</span>
          <span className="text-xs text-muted">{t.screeningDetail.supportsMax50}</span>
        </label>
        {fileError && (
          <p role="alert" className="text-sm text-danger-700">
            {fileError}
          </p>
        )}

        {uploadFiles.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm font-semibold text-ink">
              <span>
                {t.screeningDetail.selectedFiles} ({uploadFiles.length})
              </span>
              <Button variant="ghost" size="sm" className="text-danger-700 hover:bg-danger-50" disabled={isUploading} onClick={() => setUploadFiles([])}>
                {t.screeningDetail.clearAll}
              </Button>
            </div>
            <ul className="flex max-h-44 flex-col gap-1.5 overflow-y-auto rounded-control border border-line bg-surface-muted p-2">
              {uploadFiles.map((file, idx) => (
                <li key={`${file.name}-${idx}`} className="flex items-center justify-between gap-2 rounded-chip bg-surface px-2.5 py-1.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="size-4 shrink-0 text-brand-700" aria-hidden="true" />
                    <span className="truncate text-ink">{file.name}</span>
                    <span className="shrink-0 text-xs text-muted">{(file.size / 1024).toFixed(0)} KB</span>
                  </span>
                  <IconButton
                    size="sm"
                    label={`${t.bulkUpload.remove}: ${file.name}`}
                    icon={<X className="size-4" aria-hidden="true" />}
                    disabled={isUploading}
                    onClick={() => removeFile(idx)}
                  />
                </li>
              ))}
            </ul>
            <div className="flex justify-end pt-1">
              <Button loading={isUploading} leftIcon={<Sparkles className="size-4" aria-hidden="true" />} onClick={handleBatchUpload}>
                {isUploading
                  ? t.screeningDetail.submittingBatch
                  : `${t.screeningDetail.startScreeningFiles} ${uploadFiles.length} ${t.screeningDetail.cvs}`}
              </Button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

export default BatchUploadPanel;
