import React from 'react';
import { Users, UploadCloud, Loader2, X, FileText, Sparkles } from 'lucide-react';
import { useLanguageStore } from '../../../store';

export interface BatchUploadPanelProps {
  uploadFiles: File[];
  setUploadFiles: React.Dispatch<React.SetStateAction<File[]>>;
  isUploading: boolean;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
  handleBatchUpload: () => void;
  setShowUploadZone: React.Dispatch<React.SetStateAction<boolean>>;
  setIsImportTalentModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/** Khung upload hàng loạt CV (kéo thả, danh sách file, nút import từ talent pool). Tách từ ScreeningDetailPage (G47). */
export const BatchUploadPanel: React.FC<BatchUploadPanelProps> = ({
  uploadFiles,
  setUploadFiles,
  isUploading,
  handleFileChange,
  removeFile,
  handleBatchUpload,
  setShowUploadZone,
  setIsImportTalentModalOpen,
}) => {
  const { t } = useLanguageStore();

  return (
    <div className="bg-white rounded-2xl border border-dashed border-[#1d522e]/40 p-5 md:p-6 shadow-xs space-y-4 animate-in slide-in-from-top-2 duration-150">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-[#1d522e]" />
          <h3 className="text-sm font-bold text-slate-900">
            {t.screeningDetail.uploadBatchTitle}
          </h3>
        </div>
        <button
          onClick={() => setShowUploadZone(false)}
          className="text-slate-400 hover:text-slate-600 p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">
        {t.screeningDetail.uploadBatchDesc}
      </p>

      {/* Quick Talent Pool shortcut */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100/80 text-xs text-[#174726]">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#1d522e] shrink-0" />
          <span>{t.importTalent.modalSubtitle}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowUploadZone(false);
            setIsImportTalentModalOpen(true);
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-100/60 border border-emerald-200 text-[#174726] font-bold text-xs shrink-0 transition-colors shadow-2xs cursor-pointer"
        >
          <span>{t.screeningDetail.importFromTalentPool}</span>
          <Users className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Dropzone container */}
      <div className="relative border-2 border-dashed border-slate-200 hover:border-[#1d522e] rounded-2xl p-6 text-center transition-colors bg-slate-50/50">
        <input
          type="file"
          multiple
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileChange}
          disabled={isUploading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-xs font-bold text-slate-700">
          {t.screeningDetail.clickOrDrag}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          {t.screeningDetail.supportsMax50}
        </p>
      </div>

      {/* Staged files list */}
      {uploadFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>{t.screeningDetail.selectedFiles} ({uploadFiles.length})</span>
            <button
              type="button"
              onClick={() => setUploadFiles([])}
              className="text-rose-600 hover:underline cursor-pointer"
            >
              {t.screeningDetail.clearAll}
            </button>
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200/70">
            {uploadFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-2.5 py-1.5 bg-white rounded-lg border border-slate-200/60 text-xs shadow-2xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-[#1d522e] shrink-0" />
                  <span className="truncate text-slate-700 font-medium">
                    {file.name}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    ({(file.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="text-slate-400 hover:text-rose-600 p-0.5 ml-2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleBatchUpload}
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all disabled:opacity-50 cursor-pointer"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.screeningDetail.submittingBatch}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.screeningDetail.startScreeningFiles} {uploadFiles.length} {t.screeningDetail.cvs}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchUploadPanel;
