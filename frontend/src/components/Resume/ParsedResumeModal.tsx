import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  GraduationCap,
  ExternalLink,
  FileText,
  Download,
  Loader2,
  AlertCircle,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import type { ResumeResponse } from '../../types';
import { Portal } from '../../common';
import { useLanguageStore } from '../../store';
import { formatYearsExperience } from '../../utils';
import { resumeService } from '../../services';

export interface ParsedResumeModalProps {
  isOpen: boolean;
  resume: ResumeResponse | null;
  onClose: () => void;
  onDelete?: (resumeId: number) => void;
  defaultTab?: 'pdf' | 'profile' | 'skills' | 'experience' | 'projects';
}

export const ParsedResumeModal: React.FC<ParsedResumeModalProps> = ({
  isOpen,
  resume,
  onClose,
  onDelete,
  defaultTab = 'pdf',
}) => {
  const { t, lang } = useLanguageStore();
  const [activeTab, setActiveTab] = useState<'pdf' | 'profile' | 'skills' | 'experience' | 'projects'>(defaultTab);

  // PDF Preview State
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // In-modal delete confirmation state
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reset tab & load PDF blob on open
  useEffect(() => {
    if (!isOpen || !resume) return;

    setActiveTab(defaultTab);
    setLoadingPdf(true);
    setPdfError(null);
    setConfirmDelete(false);

    let active = true;
    let createdUrl: string | null = null;

    resumeService
      .getResumeBlobUrl(resume.id)
      .then((url) => {
        if (!active) {
          window.URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch((err) => {
        console.error('Failed to load resume PDF blob:', err);
        if (active) {
          setPdfError(
            lang === 'vi'
              ? 'Không thể tải trực tiếp file PDF. Bạn có thể mở ở tab mới hoặc tải xuống.'
              : 'Failed to load PDF document directly. You can open in a new tab or download it.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingPdf(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        window.URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, resume, defaultTab, lang]);

  if (!isOpen || !resume) return null;

  const data = resume.parsedData;
  const skills = data?.skills;
  const directFileUrl = resumeService.getResumeFileUrl(resume.id);
  const originalFilename = resume.originalFilename || 'CV_document.pdf';

  const formatExperienceSubtitle = (years: number | null | undefined) => {
    if (years == null) return 'N/A';
    if (years < 1) {
      return `${Math.round(years * 12)} ${t.parsedModal.mosExp}`;
    }
    return `${Math.round(years * 10) / 10} ${t.parsedModal.yrsExp}`;
  };

  const handleDownload = () => {
    if (blobUrl) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = originalFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      window.open(directFileUrl, '_blank');
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(resume.id);
      onClose();
    } finally {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="absolute inset-0" onClick={onClose} />

        <div className="relative w-full max-w-4xl h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 sm:p-5 pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#184e36] flex items-center justify-center font-bold text-base shrink-0">
                {data?.fullName ? data.fullName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {data?.fullName || resume.originalFilename}
                  </h3>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100 truncate max-w-[150px]">
                    {originalFilename}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {data?.email || t.parsedModal.noEmail} • {formatExperienceSubtitle(data?.totalYearsExperience)} • {data?.highestEducationLevel || 'N/A'}
                </p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Download PDF button */}
              <button
                type="button"
                onClick={handleDownload}
                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                title={lang === 'vi' ? 'Tải xuống file PDF' : 'Download PDF file'}
              >
                <Download className="w-4 h-4" />
              </button>

              {/* Direct Link in New Tab */}
              <a
                href={directFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
                title={lang === 'vi' ? 'Mở tệp ở tab mới' : 'Open in new tab'}
              >
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* In-modal Delete Option (if onDelete provided) */}
              {onDelete && (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-full px-2 py-1 animate-in fade-in">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleDelete}
                      className="text-[11px] font-bold text-rose-700 hover:text-rose-900 cursor-pointer"
                    >
                      {isDeleting ? 'Đang xóa...' : lang === 'vi' ? 'Xác nhận xóa' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="p-0.5 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-colors cursor-pointer"
                    title={lang === 'vi' ? 'Xóa hồ sơ CV này' : 'Delete this resume'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )
              )}

              {/* Close */}
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex px-4 sm:px-6 border-b border-slate-100 gap-4 sm:gap-6 text-xs font-semibold text-slate-500 bg-slate-50/50 overflow-x-auto">
            {/* Primary Tab: PDF Document View */}
            <button
              onClick={() => setActiveTab('pdf')}
              className={`py-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                activeTab === 'pdf'
                  ? 'border-[#184e36] text-[#184e36] font-bold'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Trang file PDF' : 'PDF Document'}</span>
            </button>

            {/* Structured Data Tabs */}
            <button
              onClick={() => setActiveTab('profile')}
              className={`py-3 border-b-2 transition-all cursor-pointer shrink-0 ${
                activeTab === 'profile'
                  ? 'border-[#184e36] text-[#184e36] font-bold'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              {t.parsedModal.overview}
            </button>

            <button
              onClick={() => setActiveTab('skills')}
              className={`py-3 border-b-2 transition-all cursor-pointer shrink-0 ${
                activeTab === 'skills'
                  ? 'border-[#184e36] text-[#184e36] font-bold'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              {t.parsedModal.technicalSkills}
            </button>

            <button
              onClick={() => setActiveTab('experience')}
              className={`py-3 border-b-2 transition-all cursor-pointer shrink-0 ${
                activeTab === 'experience'
                  ? 'border-[#184e36] text-[#184e36] font-bold'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              {t.parsedModal.workExperience} ({data?.experience?.length || 0})
            </button>

            <button
              onClick={() => setActiveTab('projects')}
              className={`py-3 border-b-2 transition-all cursor-pointer shrink-0 ${
                activeTab === 'projects'
                  ? 'border-[#184e36] text-[#184e36] font-bold'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              {t.parsedModal.projects} ({data?.projects?.length || 0})
            </button>
          </div>

          {/* Tab Body */}
          <div className="flex-1 overflow-hidden relative bg-slate-50/50">
            {/* 1. PDF Viewer Tab */}
            {activeTab === 'pdf' && (
              <div className="w-full h-full p-2 sm:p-3">
                <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-200/80 bg-white shadow-2xs flex flex-col">
                  {loadingPdf ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-3">
                      <Loader2 className="w-8 h-8 text-[#184e36] animate-spin" />
                      <p className="text-xs font-semibold text-slate-600">
                        {lang === 'vi'
                          ? 'Đang nạp trang file PDF của ứng viên...'
                          : 'Loading candidate PDF document...'}
                      </p>
                    </div>
                  ) : pdfError ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <div className="space-y-1 max-w-md">
                        <h4 className="text-sm font-bold text-slate-900">
                          {lang === 'vi' ? 'Không thể xem trực tiếp' : 'Unable to render file directly'}
                        </h4>
                        <p className="text-xs text-slate-500">{pdfError}</p>
                      </div>
                      <div className="flex items-center gap-3 pt-2">
                        <a
                          href={directFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#184e36] hover:bg-[#123e2b] text-white transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{lang === 'vi' ? 'Mở trong tab mới' : 'Open in new tab'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleDownload}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{lang === 'vi' ? 'Tải xuống tệp' : 'Download file'}</span>
                        </button>
                      </div>
                    </div>
                  ) : blobUrl ? (
                    <iframe
                      src={`${blobUrl}#toolbar=1&navpanes=0`}
                      title={`PDF - ${data?.fullName || resume.originalFilename}`}
                      className="w-full h-full border-0 bg-slate-50"
                    />
                  ) : null}
                </div>
              </div>
            )}

            {/* 2. Overview Profile Tab */}
            {activeTab === 'profile' && (
              <div className="p-6 overflow-y-auto h-full space-y-5 bg-white">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {t.parsedModal.totalExperience}
                    </span>
                    <p className="text-sm font-bold text-slate-800">
                      {formatYearsExperience(data?.totalYearsExperience)} {t.common.years}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {t.parsedModal.educationLevel}
                    </span>
                    <p className="text-sm font-bold text-slate-800">
                      {data?.highestEducationLevel || t.common.notSpecified}
                    </p>
                  </div>
                </div>

                {/* Education History */}
                {data?.education && data.education.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider text-slate-400">
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      {t.parsedModal.educationHistory}
                    </h4>
                    <div className="space-y-2">
                      {data.education.map((edu, idx) => (
                        <div key={idx} className="p-3 rounded-xl border border-slate-100 bg-white shadow-xs">
                          <div className="flex justify-between items-start">
                            <p className="text-xs font-bold text-slate-800">{edu.school || t.parsedModal.university}</p>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {edu.startYear ? `${edu.startYear} - ${edu.endYear || t.parsedModal.present}` : ''}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {edu.degree} {edu.major ? `in ${edu.major}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. Skills Tab */}
            {activeTab === 'skills' && (
              <div className="p-6 overflow-y-auto h-full space-y-5 bg-white">
                {skills?.languages && skills.languages.length > 0 && (
                  <div>
                    <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.programmingLanguages}</h5>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.languages.map((s, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-100">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {skills?.frameworks && skills.frameworks.length > 0 && (
                  <div>
                    <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.frameworksLibraries}</h5>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.frameworks.map((s, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 text-xs font-semibold border border-teal-100">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {skills?.databases && skills.databases.length > 0 && (
                  <div>
                    <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.databases}</h5>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.databases.map((s, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {skills?.cloud && skills.cloud.length > 0 && (
                  <div>
                    <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.cloudDevOps}</h5>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.cloud.map((s, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold border border-sky-100">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {skills?.tools && skills.tools.length > 0 && (
                  <div>
                    <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.toolsPlatforms}</h5>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.tools.map((s, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. Experience Tab */}
            {activeTab === 'experience' && (
              <div className="p-6 overflow-y-auto h-full space-y-4 bg-white">
                {data?.experience && data.experience.length > 0 ? (
                  data.experience.map((exp, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <h5 className="text-xs font-bold text-slate-900">{exp.title}</h5>
                          <p className="text-xs text-[#184e36] font-semibold">{exp.company}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {exp.startDate} - {exp.endDate || t.parsedModal.present}
                        </span>
                      </div>
                      {exp.description && (
                        <p className="text-xs text-slate-600 leading-relaxed">{exp.description}</p>
                      )}
                      {exp.technologies && exp.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {exp.technologies.map((tItem, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                              {tItem}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">{t.parsedModal.noWorkExperience}</p>
                )}
              </div>
            )}

            {/* 5. Projects Tab */}
            {activeTab === 'projects' && (
              <div className="p-6 overflow-y-auto h-full space-y-4 bg-white">
                {data?.projects && data.projects.length > 0 ? (
                  data.projects.map((proj, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2">
                      <h5 className="text-xs font-bold text-slate-900">{proj.name}</h5>
                      {proj.description && (
                        <p className="text-xs text-slate-600 leading-relaxed">{proj.description}</p>
                      )}
                      {proj.technologies && proj.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {proj.technologies.map((tItem, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium border border-emerald-100">
                              {tItem}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">{t.parsedModal.noProjects}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};

export default ParsedResumeModal;
