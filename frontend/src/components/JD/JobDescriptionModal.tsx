import React, { useState, useEffect } from 'react';
import {
  X,
  Briefcase,
  GraduationCap,
  Clock,
  MapPin,
  Laptop,
  CheckCircle2,
  Sparkles,
  Copy,
  Check,
  FileText,
  Layers,
  ListChecks,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { JdResponse } from '../../types';
import { jdService } from '../../services';
import { Portal, Skeleton } from '../../common';
import { useLanguageStore } from '../../store';

export interface JobDescriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  jdId?: number | null;
  jdData?: JdResponse | null;
}

export const JobDescriptionModal: React.FC<JobDescriptionModalProps> = ({
  isOpen,
  onClose,
  jdId,
  jdData,
}) => {
  const { t, lang } = useLanguageStore();
  const [activeTab, setActiveTab] = useState<'structured' | 'raw'>('structured');
  const [loading, setLoading] = useState(false);
  const [jd, setJd] = useState<JdResponse | null>(jdData || null);
  const [copied, setCopied] = useState(false);

  // Sync or fetch JD when modal opens
  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      return;
    }

    if (jdData) {
      setJd(jdData);
      return;
    }

    if (jdId) {
      let isMounted = true;
      setLoading(true);
      jdService
        .getJobDescriptionById(jdId)
        .then((data) => {
          if (isMounted) setJd(data);
        })
        .catch(() => {
          if (isMounted) {
            toast.error(t.jdModal.failedLoadJd);
          }
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [isOpen, jdId, jdData, t.jdModal.failedLoadJd]);

  if (!isOpen) return null;

  const parsed = jd?.parsedData;
  const rawText = jd?.rawText || '';

  // Extract skills (supporting both parsedData strings and potential SkillItem array)
  const requiredSkills: string[] =
    parsed?.requiredSkills ||
    jd?.requiredSkills?.map((s) => s.canonicalName) ||
    [];

  const preferredSkills: string[] =
    parsed?.preferredSkills ||
    jd?.preferredSkills?.map((s) => s.canonicalName) ||
    [];

  const responsibilities: string[] = parsed?.responsibilities || [];
  const minYears = parsed?.minYears ?? jd?.minYears;
  const educationLevel = parsed?.educationLevel ?? jd?.educationLevel;
  const location = parsed?.location || jd?.location;
  const workMode = parsed?.workMode || jd?.workMode;

  const formatExperience = (years: number | null | undefined) => {
    if (years == null) return t.jdModal.notSpecified;
    if (years === 0) return t.jdModal.fresher;
    if (lang === 'vi') return `${years} ${t.jdModal.years}`;
    return `${years} ${years === 1 ? 'Year' : 'Years'}`;
  };

  const handleCopyRawText = async () => {
    if (!rawText) return;
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      toast.success(t.jdModal.copiedContent);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy text to clipboard');
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={onClose} />

        {/* Modal Dialog Card */}
        <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
          
          {/* Header Bar */}
          <div className="p-5 md:p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/50">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100/80 text-[#174726] flex items-center justify-center shrink-0 shadow-2xs">
                <Briefcase className="w-6 h-6" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-bold text-slate-900 truncate">
                    {loading ? (
                      <Skeleton className="h-6 w-56 inline-block" />
                    ) : (
                      jd?.title || parsed?.title || t.jdModal.title
                    )}
                  </h3>

                  {jd?.sourceType && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                      {jd.sourceType === 'SAMPLE' ? t.jdModal.sourceSample : t.jdModal.sourceCustom}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 mt-0.5">
                  {t.jdModal.title} {jd?.id ? `• #JD-${jd.id}` : ''}
                </p>
              </div>
            </div>

            {/* Close & Action Buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              {rawText && (
                <button
                  onClick={handleCopyRawText}
                  title={t.jdModal.copyContent}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 md:px-6 bg-slate-50/80 border-b border-slate-100 text-xs">
            {/* Min Experience */}
            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
              <Clock className="w-4 h-4 text-[#1d522e] shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  {t.jdModal.minExperience}
                </span>
                <span className="font-semibold text-slate-800 truncate block">
                  {loading ? <Skeleton className="h-4 w-16" /> : formatExperience(minYears)}
                </span>
              </div>
            </div>

            {/* Education Level */}
            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
              <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  {t.jdModal.educationLevel}
                </span>
                <span className="font-semibold text-slate-800 truncate block">
                  {loading ? <Skeleton className="h-4 w-20" /> : educationLevel || t.jdModal.notSpecified}
                </span>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  {t.jdModal.location}
                </span>
                <span className="font-semibold text-slate-800 truncate block">
                  {loading ? <Skeleton className="h-4 w-16" /> : location || t.jdModal.notSpecified}
                </span>
              </div>
            </div>

            {/* Work Mode */}
            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
              <Laptop className="w-4 h-4 text-teal-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  {t.jdModal.workMode}
                </span>
                <span className="font-semibold text-slate-800 truncate block">
                  {loading ? <Skeleton className="h-4 w-16" /> : workMode || t.jdModal.notSpecified}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-100">
            <button
              onClick={() => setActiveTab('structured')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'structured'
                  ? 'border-[#174726] text-[#174726]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{t.jdModal.tabStructured}</span>
              {(requiredSkills.length > 0 || preferredSkills.length > 0) && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100/70 text-[#174726]">
                  {requiredSkills.length + preferredSkills.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('raw')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'raw'
                  ? 'border-[#174726] text-[#174726]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t.jdModal.tabRawText}</span>
            </button>
          </div>

          {/* Tab Content Body (Scrollable) */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700">
            {loading ? (
              <div className="space-y-4 py-4">
                <Skeleton className="h-8 w-1/3" />
                <div className="flex gap-2">
                  <Skeleton className="h-7 w-20 rounded-full" />
                  <Skeleton className="h-7 w-24 rounded-full" />
                  <Skeleton className="h-7 w-28 rounded-full" />
                </div>
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : activeTab === 'structured' ? (
              <>
                {/* 1. Required Skills Section */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-md bg-emerald-100/80 text-[#174726] flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {t.jdModal.requiredSkills} ({requiredSkills.length})
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {t.jdModal.requiredSkillsDesc}
                    </span>
                  </div>

                  {requiredSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {requiredSkills.map((skill, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50/80 text-[#174726] border border-emerald-200/80 shadow-2xs hover:bg-emerald-100/60 transition-colors"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1d522e]" />
                          <span>{skill}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-400 italic">
                      {t.jdModal.noSkillsParsed}
                    </div>
                  )}
                </div>

                {/* 2. Preferred Skills Section */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-md bg-sky-100 text-sky-700 flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {t.jdModal.preferredSkills} ({preferredSkills.length})
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {t.jdModal.preferredSkillsDesc}
                    </span>
                  </div>

                  {preferredSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {preferredSkills.map((skill, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200 shadow-2xs hover:bg-sky-100/60 transition-colors"
                        >
                          <Sparkles className="w-3 h-3 text-sky-500" />
                          <span>{skill}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-400 italic">
                      {t.jdModal.noSkillsParsed}
                    </div>
                  )}
                </div>

                {/* 3. Responsibilities Section */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 flex items-center justify-center">
                      <ListChecks className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      {t.jdModal.responsibilities}
                    </h4>
                  </div>

                  {responsibilities.length > 0 ? (
                    <ul className="space-y-2 pt-1">
                      {responsibilities.map((item, index) => (
                        <li
                          key={index}
                          className="text-xs text-slate-700 bg-slate-50/70 p-3 rounded-xl border border-slate-100 flex items-start gap-2.5 leading-relaxed"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-400 italic">
                      {t.jdModal.noResponsibilities}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Raw Text View */
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{t.jdModal.tabRawText} ({rawText.length} characters)</span>
                  <button
                    onClick={handleCopyRawText}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : t.jdModal.copyContent}</span>
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed selection:bg-emerald-100">
                  {rawText || (
                    <div className="flex items-center gap-2 text-slate-400 italic">
                      <AlertCircle className="w-4 h-4" />
                      <span>No raw text available</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-4 md:px-6 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400 text-[11px]">
              Screenly AI • Deterministic Matching Engine
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl border border-slate-200 shadow-2xs transition-colors cursor-pointer"
            >
              {t.common?.close || 'Close'}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
};
