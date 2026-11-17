import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  X,
  Loader2,
  Sparkles,
  Send,
  Check,
  Briefcase,
} from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, jdService, matchingService } from '../../services';
import type { JdResponse, MatchResponse, ResumeResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Portal } from '../../common';
import { FitReportCard } from '../Match';

interface ApplyJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  jd: JdResponse | null;
  onSuccess?: () => void;
}

export const ApplyJobModal: React.FC<ApplyJobModalProps> = ({
  isOpen,
  onClose,
  jd,
  onSuccess,
}) => {
  const { t, lang } = useLanguageStore();

  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Uploading new resume state
  const [isUploading, setIsUploading] = useState(false);

  // N8: Fit Report xem trước khi apply (gắn theo resumeId: đổi CV thì báo cáo cũ tự ẩn)
  const [fitPreview, setFitPreview] = useState<{ resumeId: number; match: MatchResponse } | null>(null);
  const [isLoadingFit, setIsLoadingFit] = useState(false);

  useEffect(() => {
    if (!isOpen || !jd) return;

    setLoadingResumes(true);
    resumeService
      .getMyResumes()
      .then((data) => {
        const list = data || [];
        setResumes(list);
        if (list.length > 0) {
          setSelectedResumeId(list[0].id);
        }
      })
      .catch(() => {
        toast.error('Failed to load your resumes');
      })
      .finally(() => {
        setLoadingResumes(false);
      });
  }, [isOpen, jd]);

  if (!isOpen || !jd) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds 5MB limit');
      return;
    }

    setIsUploading(true);
    try {
      const uploadRes = await resumeService.uploadResume(file);
      toast.success(
        lang === 'vi'
          ? 'Đã tải lên CV thành công! Đang tự động phân tích...'
          : 'CV uploaded successfully! Automatically parsing...'
      );
      // Refresh resumes list
      const refreshed = await resumeService.getMyResumes();
      setResumes(refreshed || []);
      if (uploadRes?.resumeId) {
        setSelectedResumeId(uploadRes.resumeId);
      } else if (refreshed && refreshed.length > 0) {
        setSelectedResumeId(refreshed[0].id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload resume';
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handlePreviewFit = async () => {
    if (!selectedResumeId) return;
    const resumeId = selectedResumeId;
    setIsLoadingFit(true);
    try {
      // Cùng API với "New Match": kết quả được lưu lại nên nhà tuyển dụng sẽ thấy đúng con số này
      const match = await matchingService.matchResumeWithJd({ resumeId, jdId: jd.id });
      setFitPreview({ resumeId, match });
    } catch (err: unknown) {
      // Lấy message của backend (ApiResponse.message); CV chưa parse xong -> thông báo riêng
      const apiMessage = (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? '';
      toast.error(apiMessage.includes('READY') ? t.fitReport.notReady : t.fitReport.failed);
    } finally {
      setIsLoadingFit(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId) {
      toast.error(
        lang === 'vi'
          ? 'Vui lòng chọn 1 bản CV để nộp hồ sơ'
          : 'Please select a resume to apply'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await jdService.applyToJob(jd.id, {
        resumeId: selectedResumeId,
        note: coverNote.trim() || undefined,
      });

      toast.success(t.exploreJobsPage.applySuccess);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to submit application';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="absolute inset-0" onClick={onClose} />

        <div className="relative w-full max-w-xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-5 md:p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] flex items-center justify-center border border-emerald-100 shrink-0">
                <Send className="w-5 h-5 text-[#1d522e]" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-bold text-slate-900">
                  {t.exploreJobsPage.applyModalTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[#1d522e]" />
                  <span className="font-semibold text-slate-800 truncate">
                    {jd.title}
                  </span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleApply} className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* Resume Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  {t.exploreJobsPage.selectResume}
                </label>
                <label className="text-[11px] font-bold text-[#174726] hover:underline cursor-pointer flex items-center gap-1">
                  <Upload className="w-3 h-3" />
                  <span>
                    {isUploading ? (
                      <Loader2 className="w-3 h-3 animate-spin inline" />
                    ) : (
                      t.exploreJobsPage.uploadNewResume
                    )}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    className="hidden"
                    disabled={isUploading}
                    onChange={handleFileUpload}
                  />
                </label>
              </div>

              {loadingResumes ? (
                <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1d522e]" />
                  <span>{t.common.loading}</span>
                </div>
              ) : resumes.length === 0 ? (
                <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-3 bg-slate-50/50">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-[#174726] mx-auto flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {lang === 'vi'
                        ? 'Bạn chưa có bản CV nào trong hệ thống'
                        : 'No resumes found in your profile'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {lang === 'vi'
                        ? 'Tải lên CV đầu tiên để bắt đầu ứng tuyển ngay lập tức'
                        : 'Upload your first resume to start applying immediately'}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-xs cursor-pointer transition-all">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.exploreJobsPage.uploadNewResume}</span>
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      className="hidden"
                      disabled={isUploading}
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {resumes.map((resume) => {
                    const isSelected = selectedResumeId === resume.id;
                    const parsed = resume.parsedData;
                    const expYears = parsed?.totalYearsExperience;
                    const skills = [
                      ...(parsed?.skills?.languages || []),
                      ...(parsed?.skills?.frameworks || []),
                    ];

                    return (
                      <div
                        key={resume.id}
                        onClick={() => setSelectedResumeId(resume.id)}
                        className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-[#1d522e] bg-[#c8eac2]/25 shadow-2xs ring-1 ring-[#1d522e]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-slate-100 text-[#174726] flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-900 truncate">
                              {parsed?.fullName || resume.originalFilename}
                            </h4>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                              {expYears != null && (
                                <span>
                                  {expYears === 0
                                    ? t.common.fresher
                                    : `${expYears} ${t.common.years}`}
                                </span>
                              )}
                              {skills.length > 0 && (
                                <span className="truncate">
                                  • {skills.slice(0, 3).join(', ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-[#1d522e] bg-[#1d522e] text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* N8: Fit Report trước khi apply */}
            {selectedResumeId && (
              <div className="space-y-2">
                {fitPreview?.resumeId === selectedResumeId ? (
                  <FitReportCard match={fitPreview.match} />
                ) : (
                  <button
                    type="button"
                    onClick={handlePreviewFit}
                    disabled={isLoadingFit}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 text-xs font-semibold text-[#174726] hover:bg-emerald-50 disabled:opacity-60 transition-colors"
                  >
                    {isLoadingFit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {isLoadingFit ? t.fitReport.loading : t.fitReport.preview}
                  </button>
                )}
              </div>
            )}

            {/* Cover Note */}
            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-bold text-slate-800 block">
                {t.exploreJobsPage.coverNote}
              </label>
              <textarea
                rows={3}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder={t.exploreJobsPage.coverNotePlaceholder}
                className="w-full p-3 text-xs rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] leading-relaxed"
              />
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !selectedResumeId || resumes.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-xs transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.exploreJobsPage.applying}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                    <span>{t.exploreJobsPage.confirmApply}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};

export default ApplyJobModal;
