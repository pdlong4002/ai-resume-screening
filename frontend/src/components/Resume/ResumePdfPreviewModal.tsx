import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Download,
  ExternalLink,
  Sparkles,
  Loader2,
  AlertCircle,
  Briefcase,
  GraduationCap,
  Calendar,
  Layers,
} from 'lucide-react';
import { Portal } from '../../common';
import { useLanguageStore } from '../../store';
import { resumeService } from '../../services';
import type { ResumeResponse } from '../../types';

export interface ResumePdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeId: number;
  candidateName?: string;
  candidateEmail?: string;
  initialResumeData?: ResumeResponse | null;
}

export const ResumePdfPreviewModal: React.FC<ResumePdfPreviewModalProps> = ({
  isOpen,
  onClose,
  resumeId,
  candidateName,
  candidateEmail,
  initialResumeData,
}) => {
  const { t, lang } = useLanguageStore();

  const [activeTab, setActiveTab] = useState<'pdf' | 'ai'>('pdf');
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [resumeData, setResumeData] = useState<ResumeResponse | null>(
    initialResumeData || null
  );
  const [loadingResumeData, setLoadingResumeData] = useState(false);

  // Load PDF Blob when modal opens or resumeId changes
  useEffect(() => {
    if (!isOpen || !resumeId) return;

    setActiveTab('pdf');
    setLoadingPdf(true);
    setPdfError(null);

    let active = true;
    let createdUrl: string | null = null;

    resumeService
      .getResumeBlobUrl(resumeId)
      .then((url) => {
        if (!active) {
          window.URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch((err) => {
        console.error('Failed to load PDF file:', err);
        if (active) {
          setPdfError(
            lang === 'vi'
              ? 'Không thể tải trực tiếp file PDF. Bạn có thể mở ở tab mới hoặc tải xuống.'
              : 'Failed to load PDF document directly. You can open in a new tab or download it.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoadingPdf(false);
        }
      });

    // Also fetch structured resume data if not available
    if (!initialResumeData) {
      setLoadingResumeData(true);
      resumeService
        .getResumeById(resumeId)
        .then((res) => {
          if (active) setResumeData(res);
        })
        .catch(() => {
          // Non-critical, ignore
        })
        .finally(() => {
          if (active) setLoadingResumeData(false);
        });
    } else {
      setResumeData(initialResumeData);
    }

    return () => {
      active = false;
      if (createdUrl) {
        window.URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, resumeId, initialResumeData, lang]);

  if (!isOpen) return null;

  const directFileUrl = resumeService.getResumeFileUrl(resumeId);
  const displayName = candidateName || resumeData?.parsedData?.fullName || 'Ứng viên';
  const displayEmail = candidateEmail || resumeData?.parsedData?.email;
  const originalFilename = resumeData?.originalFilename || `CV_${displayName}.pdf`;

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

  const parsed = resumeData?.parsedData;

  return (
    <Portal>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="absolute inset-0" onClick={onClose} />

        <div className="relative w-full max-w-5xl h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center font-bold text-sm shrink-0">
                <FileText className="w-5 h-5 text-[#1d522e]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {displayName}
                  </h3>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100 truncate max-w-[160px]">
                    {originalFilename}
                  </span>
                </div>
                {displayEmail && (
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {displayEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Tab Switcher & Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Tab Pills */}
              <div className="flex items-center p-1 bg-slate-100/90 rounded-2xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('pdf')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    activeTab === 'pdf'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-[#1d522e]" />
                  <span>{t.exploreJobsPage?.pdfViewerTabPdf || 'Trang file PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ai')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    activeTab === 'ai'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t.exploreJobsPage?.pdfViewerTabAi || 'Phân tích AI'}</span>
                </button>
              </div>

              {/* Download */}
              <button
                type="button"
                onClick={handleDownload}
                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                title={t.exploreJobsPage?.downloadPdf || 'Tải file PDF'}
              >
                <Download className="w-4 h-4" />
              </button>

              {/* Open in new tab */}
              <a
                href={directFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
                title={t.exploreJobsPage?.openInNewTab || 'Mở ở tab mới'}
              >
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* Close button */}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Body */}
          <div className="flex-1 bg-slate-50/70 p-3 sm:p-4 overflow-hidden relative">
            {activeTab === 'pdf' ? (
              <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-200/80 bg-white shadow-2xs flex flex-col">
                {loadingPdf ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-3">
                    <Loader2 className="w-8 h-8 text-[#1d522e] animate-spin" />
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
                        {lang === 'vi' ? 'Không thể nạp tệp trực tiếp' : 'Unable to render file directly'}
                      </h4>
                      <p className="text-xs text-slate-500">{pdfError}</p>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <a
                        href={directFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#1d522e] hover:bg-[#174726] text-white transition-colors"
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
                    title={`PDF - ${displayName}`}
                    className="w-full h-full border-0 rounded-2xl bg-slate-50"
                  />
                ) : null}
              </div>
            ) : (
              /* AI Parsed Structured Data View */
              <div className="w-full h-full bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 sm:p-6 overflow-y-auto space-y-6">
                {loadingResumeData ? (
                  <div className="flex items-center justify-center py-20 space-y-2">
                    <Loader2 className="w-6 h-6 text-[#1d522e] animate-spin" />
                  </div>
                ) : !parsed ? (
                  <div className="text-center py-16 space-y-2">
                    <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-500">
                      {lang === 'vi'
                        ? 'Chưa có thông tin bóc tách AI cho hồ sơ này.'
                        : 'No AI parsed data available for this resume.'}
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Candidate Overview Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100/80">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#174726]">
                          {lang === 'vi' ? 'Kinh nghiệm tổng' : 'Total Experience'}
                        </span>
                        <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#1d522e]" />
                          <span>
                            {parsed.totalYearsExperience != null
                              ? parsed.totalYearsExperience === 0
                                ? 'Fresher'
                                : `${parsed.totalYearsExperience} ${lang === 'vi' ? 'năm' : 'years'}`
                              : 'N/A'}
                          </span>
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100/80">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                          {lang === 'vi' ? 'Trình độ học vấn' : 'Education Level'}
                        </span>
                        <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                          <GraduationCap className="w-4 h-4 text-indigo-600" />
                          <span className="truncate">
                            {parsed.highestEducationLevel || 'N/A'}
                          </span>
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100/80">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                          {lang === 'vi' ? 'Số dự án / vị trí' : 'Projects / Roles'}
                        </span>
                        <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                          <Briefcase className="w-4 h-4 text-amber-600" />
                          <span>
                            {(parsed.projects?.length || 0) + (parsed.experience?.length || 0)}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Technical Skills */}
                    {parsed.skills && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#1d522e]" />
                          <span>{lang === 'vi' ? 'Kỹ năng chuyên môn' : 'Technical Skills'}</span>
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          {parsed.skills.languages && parsed.skills.languages.length > 0 && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">
                                {lang === 'vi' ? 'Ngôn ngữ lập trình' : 'Languages'}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {parsed.skills.languages.map((item, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {parsed.skills.frameworks && parsed.skills.frameworks.length > 0 && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">
                                Frameworks / Thư viện
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {parsed.skills.frameworks.map((item, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-100"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {parsed.skills.databases && parsed.skills.databases.length > 0 && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">
                                {lang === 'vi' ? 'Cơ sở dữ liệu' : 'Databases'}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {parsed.skills.databases.map((item, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-100"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {parsed.skills.tools && parsed.skills.tools.length > 0 && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">
                                {lang === 'vi' ? 'Công cụ & Hạ tầng' : 'Tools & Infrastructure'}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {parsed.skills.tools.map((item, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Projects Timeline */}
                    {parsed.projects && parsed.projects.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-[#1d522e]" />
                          <span>{lang === 'vi' ? 'Dự án thực tế' : 'Projects'}</span>
                        </h4>
                        <div className="space-y-3">
                          {parsed.projects.map((proj, idx) => (
                            <div
                              key={idx}
                              className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-2"
                            >
                              <h5 className="text-xs font-bold text-slate-900">
                                {proj.name}
                              </h5>
                              {proj.description && (
                                <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line">
                                  {proj.description}
                                </p>
                              )}
                              {proj.technologies && proj.technologies.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {proj.technologies.map((tech, tIdx) => (
                                    <span
                                      key={tIdx}
                                      className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white text-slate-700 border border-slate-200"
                                    >
                                      {tech}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Education */}
                    {parsed.education && parsed.education.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{lang === 'vi' ? 'Học vấn & Trường học' : 'Education'}</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {parsed.education.map((edu, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-1 text-xs"
                            >
                              <h5 className="font-bold text-slate-900">{edu.school}</h5>
                              <p className="text-slate-600 text-[11px]">
                                {edu.degree} {edu.major ? `• ${edu.major}` : ''}
                              </p>
                              {(edu.startYear || edu.endYear) && (
                                <p className="text-[10px] text-slate-400">
                                  {edu.startYear} - {edu.endYear || 'Hiện tại'}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};

export default ResumePdfPreviewModal;
