import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, taskService } from '../../services';
import { TOAST_MESSAGES } from '../../constants';
import { Portal } from '../../common';
import { useLanguageStore } from '../../store';
import type { ResumeResponse } from '../../types';

export interface ResumeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (resumeId: number) => void;
  /** N10: CV hiện có của ứng viên; nếu có thì cho chọn "đây là bản mới của CV ..." */
  existingResumes?: ResumeResponse[];
}

export const ResumeUploadModal: React.FC<ResumeUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  existingResumes,
}) => {
  const { t } = useLanguageStore();
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [previousResumeId, setPreviousResumeId] = useState<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Chỉ CV của chính ứng viên đã xử lý xong mới làm bản cũ được (CV trong screening của recruiter thì không)
  const versionCandidates = (existingResumes ?? []).filter((r) => r.status === 'READY' && !r.screeningId);

  const validateAndSetFile = (selectedFile: File) => {
    const validExtensions = ['.pdf', '.docx'];
    const hasValidExt = validExtensions.some((ext) =>
      selectedFile.name.toLowerCase().endsWith(ext)
    );

    if (!hasValidExt) {
      toast.error('Only PDF and DOCX files are supported.');
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds the 5MB limit.');
      return;
    }

    setFile(selectedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsProcessing(true);
    setStatusText(t.uploadModal.uploading);

    try {
      // 1. Upload file and obtain taskId
      const uploadResult = await resumeService.uploadResume(file, previousResumeId);
      const taskId = uploadResult.taskId;
      const resumeId = uploadResult.resumeId;

      setStatusText(t.uploadModal.parsing);

      // 2. Poll task status until DONE or FAILED
      await taskService.pollUntilDone(taskId, 1500, 60000);

      toast.success(TOAST_MESSAGES.UPLOAD_SUCCESS);
      onSuccess(resumeId);
      handleClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to process resume';
      toast.error(msg);
      setIsProcessing(false);
      setStatusText('');
    }
  };

  const handleClose = () => {
    if (isProcessing) return;
    setFile(null);
    setIsProcessing(false);
    setStatusText('');
    setPreviousResumeId(undefined);
    onClose();
  };

  return (
    <Portal>
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={handleClose} />

      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 z-10 space-y-5 animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">{t.uploadModal.title}</h3>
            <p className="text-xs text-slate-500">{t.uploadModal.subtitle}</p>
          </div>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drag and Drop Zone */}
        {!file && !isProcessing && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-emerald-600 bg-emerald-50/50'
                : 'border-slate-200 hover:border-emerald-400 bg-slate-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#184e36] flex items-center justify-center mx-auto mb-3 shadow-xs">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-slate-800">
              {t.uploadModal.dragDropText}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {t.uploadModal.dragDropSubtext}
            </p>
          </div>
        )}

        {/* Selected File State */}
        {file && !isProcessing && (
          <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#184e36] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {file.name}
                </p>
                <p className="text-[10px] text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              onClick={() => setFile(null)}
              className="text-xs font-semibold text-slate-400 hover:text-rose-600 px-2 py-1"
            >
              {t.uploadModal.change}
            </button>
          </div>
        )}

        {/* N10: chọn bản cũ để theo dõi điểm qua các phiên bản */}
        {file && !isProcessing && versionCandidates.length > 0 && (
          <div className="space-y-1.5">
            <label htmlFor="previous-resume" className="block text-xs font-semibold text-slate-700">
              {t.uploadModal.previousVersionLabel}
            </label>
            <select
              id="previous-resume"
              value={previousResumeId ?? ''}
              onChange={(e) => setPreviousResumeId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#184e36]/20 cursor-pointer"
            >
              <option value="">{t.uploadModal.previousVersionNone}</option>
              {versionCandidates.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.parsedData?.fullName ? `${r.originalFilename} (${r.parsedData.fullName})` : r.originalFilename}
                </option>
              ))}
            </select>
            {previousResumeId && (
              <p className="text-[11px] text-slate-500">{t.uploadModal.previousVersionHint}</p>
            )}
          </div>
        )}

        {/* Processing State with Live Step Progress */}
        {isProcessing && (
          <div className="py-6 px-4 text-center space-y-4 bg-slate-50 rounded-2xl border border-slate-200/80">
            <div className="relative flex items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600/10 text-[#184e36] flex items-center justify-center animate-pulse">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">{statusText}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {t.uploadModal.normalizing}
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all disabled:opacity-50"
          >
            {t.uploadModal.cancel}
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || isProcessing}
            className="px-5 py-2 text-xs font-bold text-white bg-[#184e36] hover:bg-[#123e2b] shadow-sm hover:shadow rounded-full transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{t.uploadModal.uploadAndParse}</span>
          </button>
        </div>
      </div>
    </div>
    </Portal>
  );
};

export default ResumeUploadModal;
