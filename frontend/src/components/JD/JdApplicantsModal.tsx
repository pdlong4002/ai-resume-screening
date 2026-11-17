import React, { useState, useEffect } from 'react';
import {
  Users,
  X,
  Mail,
  Clock,
  GraduationCap,
  Calendar,
  Briefcase,
  FileText,
  Sparkles,
  Trash2,
  AlertTriangle,
  ClipboardCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { jdService, resumeService } from '../../services';
import type { JdResponse, JobApplicationResponse, ResumeResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Portal, Skeleton } from '../../common';
import { ParsedResumeModal, ResumePdfPreviewModal } from '../Resume';
import { FitReportCard } from '../Match';

interface JdApplicantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  jd: JdResponse | null;
  onApplicationDeleted?: () => void;
}

export const JdApplicantsModal: React.FC<JdApplicantsModalProps> = ({
  isOpen,
  onClose,
  jd,
  onApplicationDeleted,
}) => {
  const { t, lang } = useLanguageStore();

  const [applications, setApplications] = useState<JobApplicationResponse[]>([]);
  const [loading, setLoading] = useState(false);

  // Embedded PDF Preview Modal
  const [selectedPdfApplicant, setSelectedPdfApplicant] = useState<JobApplicationResponse | null>(null);

  // Parsed Resume View (AI Breakdown)
  const [selectedResume, setSelectedResume] = useState<ResumeResponse | null>(null);
  const [loadingResume, setLoadingResume] = useState(false);

  // Deleting applicant application state
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // N8: Fit Report đang mở (theo id hồ sơ ứng tuyển)
  const [openFitId, setOpenFitId] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen || !jd) return;

    setLoading(true);
    jdService
      .getJdApplications(jd.id)
      .then((data) => {
        setApplications(data || []);
      })
      .catch(() => {
        toast.error('Failed to load candidate applications');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, jd]);

  if (!isOpen || !jd) return null;

  const handleViewResume = async (resumeId: number) => {
    setLoadingResume(true);
    try {
      const res = await resumeService.getResumeById(resumeId);
      setSelectedResume(res);
    } catch {
      toast.error('Failed to load resume details');
    } finally {
      setLoadingResume(false);
    }
  };

  const handleDeleteApplicant = async (appId: number) => {
    setDeletingId(appId);
    try {
      await jdService.deleteJobApplication(appId);
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      setConfirmDeleteId(null);
      toast.success(
        t.exploreJobsPage?.deleteApplicantSuccess || 'Đã xóa ứng viên khỏi vị trí tuyển dụng thành công!'
      );
      if (onApplicationDeleted) {
        onApplicationDeleted();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa hồ sơ ứng viên');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="absolute inset-0" onClick={onClose} />

        <div className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-5 md:p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] flex items-center justify-center border border-emerald-100 shrink-0">
                <Users className="w-5 h-5 text-[#1d522e]" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-bold text-slate-900">
                  {t.exploreJobsPage.applicantsList}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[#1d522e]" />
                  <span className="font-semibold text-slate-800 truncate">
                    {jd.title}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#174726] border border-emerald-100">
                    {applications.length} {t.jobsPage.applicants}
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

          {/* Body */}
          <div className="p-6 overflow-y-auto flex-1 space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                ))}
              </div>
            ) : applications.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  {t.exploreJobsPage.noApplicants}
                </p>
              </div>
            ) : (
              applications.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-[#1d522e]/40 transition-all bg-white shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center font-bold text-xs shrink-0">
                        {app.candidateName?.charAt(0).toUpperCase() || 'C'}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate flex items-center gap-2">
                          <span className="truncate">{app.candidateName}</span>
                          {app.fit && (
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                                app.fit.score >= 75
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : app.fit.score >= 50
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                              title={t.fitReport.title}
                            >
                              {app.fit.score}/100
                            </span>
                          )}
                        </h4>
                        {app.candidateEmail && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{app.candidateEmail}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions: View PDF, AI Breakdown, Delete */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Primary Button: View Candidate PDF Document directly */}
                      <button
                        type="button"
                        onClick={() => setSelectedPdfApplicant(app)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 hover:border-emerald-300 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                        title="Xem trực tiếp trang file PDF của ứng viên"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1d522e]" />
                        <span>{t.exploreJobsPage?.viewPdfCv || 'Xem file PDF'}</span>
                      </button>

                      {/* Secondary: Quick AI Parsed info */}
                      <button
                        type="button"
                        disabled={loadingResume}
                        onClick={() => handleViewResume(app.resumeId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                        title="Xem bóc tách dữ liệu AI (Kỹ năng, Kinh nghiệm, Học vấn)"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span className="hidden sm:inline">
                          {t.exploreJobsPage?.pdfViewerTabAi || 'Phân tích AI'}
                        </span>
                      </button>

                      {/* Delete Applicant Button */}
                      {confirmDeleteId === app.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-full px-2 py-0.5 animate-in fade-in duration-100">
                          <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                          <button
                            type="button"
                            disabled={deletingId === app.id}
                            onClick={() => handleDeleteApplicant(app.id)}
                            className="text-[11px] font-bold text-rose-700 hover:text-rose-900 transition-colors cursor-pointer"
                          >
                            {deletingId === app.id
                              ? 'Đang xóa...'
                              : lang === 'vi'
                              ? 'Xác nhận xóa'
                              : 'Confirm delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-0.5 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer ml-1"
                            title="Hủy"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(app.id)}
                          className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title={t.exploreJobsPage?.deleteApplicant || 'Xóa ứng viên khỏi vị trí này'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Attributes: Exp, Education & Applied Date */}
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-600 pt-1">
                    {app.resumeExperienceYears != null && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 rounded-lg border border-slate-100 font-medium">
                        <Clock className="w-3 h-3 text-[#1d522e]" />
                        <span>
                          {app.resumeExperienceYears === 0
                            ? t.common.fresher
                            : `${app.resumeExperienceYears} ${t.common.years}`}
                        </span>
                      </span>
                    )}

                    {app.resumeEducationLevel && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 rounded-lg border border-slate-100 font-medium">
                        <GraduationCap className="w-3 h-3 text-indigo-600" />
                        <span>{app.resumeEducationLevel}</span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 rounded-lg border border-slate-100 text-slate-400 ml-auto">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{new Date(app.createdAt).toLocaleDateString()}</span>
                    </span>
                  </div>

                  {/* Note */}
                  {app.note && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 leading-relaxed italic">
                      "{app.note}"
                    </div>
                  )}

                  {/* Skills tags */}
                  {app.resumeSkills && app.resumeSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {app.resumeSkills.slice(0, 6).map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100"
                        >
                          {skill}
                        </span>
                      ))}
                      {app.resumeSkills.length > 6 && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500">
                          +{app.resumeSkills.length - 6}
                        </span>
                      )}
                    </div>
                  )}

                  {/* N8: Fit Report - cùng con số ứng viên đã thấy khi apply */}
                  <div className="pt-1 space-y-2">
                    {app.fit ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <button
                            type="button"
                            onClick={() => setOpenFitId(openFitId === app.id ? null : app.id)}
                            aria-expanded={openFitId === app.id}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-200 text-[#174726] font-semibold hover:bg-emerald-50 transition-colors"
                          >
                            <ClipboardCheck className="w-3 h-3" />
                            {openFitId === app.id ? t.fitReport.hide : t.fitReport.open}
                          </button>
                          <span>{t.fitReport.matchedCount.replace('{count}', String(app.fit.matchedCount))}</span>
                          {app.fit.missingSkills.length > 0 && (
                            <span className="text-rose-600">
                              {t.fitReport.missing}: {app.fit.missingSkills.slice(0, 3).join(', ')}
                              {app.fit.missingSkills.length > 3 ? ` +${app.fit.missingSkills.length - 3}` : ''}
                            </span>
                          )}
                          {app.fit.claimedSkills.length > 0 && (
                            <span className="text-sky-700">
                              {t.fitReport.claimed}: {app.fit.claimedSkills.join(', ')}
                            </span>
                          )}
                        </div>
                        {openFitId === app.id && <FitReportCard matchId={app.fit.matchId} />}
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic">{t.fitReport.notAvailable}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold rounded-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {t.exploreJobsPage.closeModal}
            </button>
          </div>
        </div>
      </div>

      {/* Embedded PDF Document Preview Modal */}
      {selectedPdfApplicant && (
        <ResumePdfPreviewModal
          isOpen={selectedPdfApplicant !== null}
          resumeId={selectedPdfApplicant.resumeId}
          candidateName={selectedPdfApplicant.candidateName}
          candidateEmail={selectedPdfApplicant.candidateEmail}
          onClose={() => setSelectedPdfApplicant(null)}
        />
      )}

      {/* AI Parsed Resume Modal */}
      {selectedResume && (
        <ParsedResumeModal
          isOpen={selectedResume !== null}
          resume={selectedResume}
          onClose={() => setSelectedResume(null)}
        />
      )}
    </Portal>
  );
};

export default JdApplicantsModal;
