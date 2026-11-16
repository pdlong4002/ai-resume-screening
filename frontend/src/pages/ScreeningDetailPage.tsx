import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Users,
  Briefcase,
  FileCheck2,
  UploadCloud,
  Loader2,
  Search,
  X,
  FileText,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
  Save,
  RefreshCw,
  Award,
  Maximize2,
  GraduationCap,
  Code2,
  Eye,
} from 'lucide-react';

import { toast } from 'sonner';
import { screeningService, taskService } from '../services';
import type {
  ScreeningResponse,
  ScreeningItemResponse,
  ScreeningDecision,
  ResumeResponse,
} from '../types';
import { Skeleton, EmptyState, Portal } from '../common';
import {
  ScoreCircle,
  ScoreBreakdownBars,
  SkillsComparisonColumns,
  AiExplanationCard,
} from '../components/Match';
import { ParsedResumeModal } from '../components/Resume';
import { JobDescriptionModal } from '../components/JD';
import { ScreeningAnalyticsCard } from '../components/Analytics';
import { ImportTalentModal, ScreeningStatusBadge } from '../components/Screening';

import { useLanguageStore } from '../store';

const formatExperience = (years: number | null | undefined, lang: string, t: any) => {
  if (years == null) return t.common.notSpecified;
  if (years === 0) return t.common.fresher;
  if (years < 1) {
    const months = Math.round(years * 12);
    if (lang === 'vi') return `${months} Tháng`;
    return months <= 1 ? '1 Month' : `${months} Months`;
  }
  const rounded = Math.round(years * 10) / 10;
  if (lang === 'vi') return `${rounded} Năm`;
  return `${rounded} ${rounded === 1 ? 'Year' : 'Years'}`;
};

export const ScreeningDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const screeningId = id ? parseInt(id, 10) : 0;
  const { t, lang } = useLanguageStore();

  // Screening header & results state
  const [screening, setScreening] = useState<ScreeningResponse | null>(null);
  const [items, setItems] = useState<ScreeningItemResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingScreening, setLoadingScreening] = useState(true);
  const [loadingItems, setLoadingItems] = useState(true);

  // Pagination & filter state
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<ScreeningDecision | 'ALL'>('ALL');
  const [sortOption, setSortOption] = useState<'score_desc' | 'score_asc' | 'name_asc'>('score_desc');
  const [minScoreFilter, setMinScoreFilter] = useState<number | undefined>(undefined);

  // Batch Upload state
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [taskProgress, setTaskProgress] = useState<{ done: number; failed: number; total: number } | null>(null);
  const [showUploadZone, setShowUploadZone] = useState(false);

  // Candidate Detail Drawer state
  const [selectedCandidate, setSelectedCandidate] = useState<ScreeningItemResponse | null>(null);
  const [drawerTab, setDrawerTab] = useState<'match' | 'cv'>('cv');
  const [cvSubTab, setCvSubTab] = useState<'experience' | 'projects' | 'education' | 'skills' | 'raw'>('experience');
  const [candidateNote, setCandidateNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Fullscreen Resume Modal state
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);

  // Job Description Modal state
  const [isJdModalOpen, setIsJdModalOpen] = useState(false);

  // Import from Talent Pool Modal state
  const [isImportTalentModalOpen, setIsImportTalentModalOpen] = useState(false);
  const existingResumeIds = useMemo(() => items.map((i) => i.resumeId), [items]);

  // Fetch Screening info
  const fetchScreeningInfo = useCallback(async () => {
    if (!screeningId) return;
    try {
      const data = await screeningService.getScreeningById(screeningId);
      setScreening(data);
    } catch {
      toast.error('Failed to load screening campaign details');
    } finally {
      setLoadingScreening(false);
    }
  }, [screeningId]);

  // Fetch Screening results
  const fetchResults = useCallback(async () => {
    if (!screeningId) return;
    setLoadingItems(true);
    try {
      let sort = 'score';
      let direction: 'asc' | 'desc' = 'desc';

      if (sortOption === 'score_asc') {
        sort = 'score';
        direction = 'asc';
      } else if (sortOption === 'name_asc') {
        sort = 'candidateName';
        direction = 'asc';
      }

      const res = await screeningService.getScreeningResults(screeningId, {
        page,
        size: pageSize,
        sort,
        direction,
        decision: decisionFilter !== 'ALL' ? decisionFilter : undefined,
        minScore: minScoreFilter,
      });

      setItems(res.items || []);
      setTotalElements(res.totalElements || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error('Failed to load candidate results');
    } finally {
      setLoadingItems(false);
    }
  }, [screeningId, page, pageSize, sortOption, decisionFilter, minScoreFilter]);

  useEffect(() => {
    fetchScreeningInfo();
  }, [fetchScreeningInfo]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Polling active background batch task
  useEffect(() => {
    if (!activeTaskId) return;

    const interval = setInterval(async () => {
      try {
        const task = await taskService.getTaskById(activeTaskId);
        setTaskStatus(task.status);
        if (task.progressTotal != null) {
          setTaskProgress({
            done: task.progressDone ?? 0,
            failed: task.progressFailed ?? 0,
            total: task.progressTotal,
          });
        }

        if (task.status === 'DONE') {
          clearInterval(interval);
          setActiveTaskId(null);
          setIsUploading(false);
          setTaskProgress(null);
          const failed = task.progressFailed ?? 0;
          if (failed > 0) {
            // G29: batch xong nhưng có CV lỗi -> cảnh báo thay vì báo thành công
            toast.warning(
              t.batchStatus.partialToast
                .replace('{failed}', String(failed))
                .replace('{total}', String(task.progressTotal ?? failed))
            );
          } else {
            toast.success('Batch processing and matching completed!');
          }
          fetchScreeningInfo();
          fetchResults();
        } else if (task.status === 'FAILED') {
          clearInterval(interval);
          setActiveTaskId(null);
          setIsUploading(false);
          setTaskProgress(null);
          toast.error(task.errorMessage || 'Batch processing encountered errors');
          fetchScreeningInfo();
          fetchResults();
        }
      } catch {
        // Continue polling
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [activeTaskId, fetchScreeningInfo, fetchResults, t.batchStatus.partialToast]);

  // Auto-refresh candidate list if any item is still waiting for match score calculation
  useEffect(() => {
    if (activeTaskId) return; // Handled by active task polling
    const hasUnscored = items.some(
      (item) => (item.score === null || item.score === undefined) && item.resumeStatus !== 'FAILED'
    );
    if (!hasUnscored || items.length === 0) return;

    const timer = setTimeout(() => {
      fetchResults();
      fetchScreeningInfo();
    }, 3500);

    return () => clearTimeout(timer);
  }, [items, activeTaskId, fetchResults, fetchScreeningInfo]);

  // Filter items in memory by candidate name search
  const displayedItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const name = item.candidateName?.toLowerCase() || '';
      const email = item.candidateEmail?.toLowerCase() || '';
      const filename = item.originalFilename?.toLowerCase() || '';
      return name.includes(q) || email.includes(q) || filename.includes(q);
    });
  }, [items, searchQuery]);



  // Aggregate score stats
  const scoreStats = useMemo(() => {
    const scores = items
      .map((i) => i.score)
      .filter((s): s is number => s !== undefined && s !== null);

    if (scores.length === 0) return { avg: 0, max: 0, min: 0 };
    const sum = scores.reduce((a, b) => a + b, 0);
    return {
      avg: Math.round(sum / scores.length),
      max: Math.max(...scores),
      min: Math.min(...scores),
    };
  }, [items]);

  // Handle Export CSV
  const handleExportCsv = async () => {
    try {
      toast.info('Generating CSV report...');
      const blob = await screeningService.exportScreeningCsv(screeningId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screening-${screeningId}-results.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded CSV report successfully!');
    } catch {
      toast.error('Failed to export CSV report');
    }
  };

  // Handle File Input Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      if (selected.length + uploadFiles.length > 50) {
        toast.error('Maximum 50 CV files allowed per batch');
        return;
      }
      setUploadFiles((prev) => [...prev, ...selected]);
    }
  };

  // Remove file from staging
  const removeFile = (index: number) => {
    setUploadFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit batch upload
  const handleBatchUpload = async () => {
    if (uploadFiles.length === 0) {
      toast.error('Please select at least one CV file');
      return;
    }

    setIsUploading(true);
    try {
      toast.info(`Uploading ${uploadFiles.length} files...`);
      const res = await screeningService.uploadBatchResumes(screeningId, uploadFiles);

      toast.success(`Accepted ${res.acceptedFiles} files for async screening`);
      setUploadFiles([]);
      setShowUploadZone(false);

      if (res.batchTaskId) {
        setActiveTaskId(res.batchTaskId);
        setTaskStatus('RUNNING');
      } else {
        setIsUploading(false);
        fetchScreeningInfo();
        fetchResults();
      }
    } catch (err: unknown) {
      setIsUploading(false);
      const msg = err instanceof Error ? err.message : 'Batch upload failed';
      toast.error(msg);
    }
  };

  // Update candidate decision directly
  const handleUpdateDecision = async (
    candidateId: number,
    newDecision: ScreeningDecision
  ) => {
    try {
      const updated = await screeningService.updateItemDecision(
        screeningId,
        candidateId,
        { decision: newDecision }
      );

      setItems((prev) =>
        prev.map((item) => (item.id === candidateId ? { ...item, decision: updated.decision } : item))
      );

      if (selectedCandidate && selectedCandidate.id === candidateId) {
        setSelectedCandidate((prev) => (prev ? { ...prev, decision: updated.decision } : null));
      }

      fetchScreeningInfo();
      toast.success(`Candidate marked as ${newDecision}`);
    } catch {
      toast.error('Failed to update decision');
    }
  };

  // Save Recruiter Note
  const handleSaveNote = async () => {
    if (!selectedCandidate) return;
    setIsSavingNote(true);
    try {
      const updated = await screeningService.updateItemDecision(
        screeningId,
        selectedCandidate.id,
        { note: candidateNote }
      );

      setItems((prev) =>
        prev.map((item) => (item.id === selectedCandidate.id ? { ...item, note: updated.note } : item))
      );

      setSelectedCandidate((prev) => (prev ? { ...prev, note: updated.note } : null));
      toast.success('Note saved successfully');
    } catch {
      toast.error('Failed to save recruiter note');
    } finally {
      setIsSavingNote(false);
    }
  };

  // Open Drawer for a Candidate
  const openCandidateDrawer = (
    candidate: ScreeningItemResponse,
    defaultTab: 'match' | 'cv' = 'cv'
  ) => {
    setSelectedCandidate(candidate);
    setDrawerTab(defaultTab);
    setCvSubTab('experience');
    setCandidateNote(candidate.note || '');
  };

  // Modal data adapter for ParsedResumeModal
  const resumeModalData: ResumeResponse | null = useMemo(() => {
    if (!selectedCandidate) return null;
    return {
      id: selectedCandidate.resumeId,
      ownerId: 0,
      screeningId: selectedCandidate.screeningId,
      originalFilename: selectedCandidate.originalFilename || 'Resume.pdf',
      contentType: 'application/pdf',
      sizeBytes: 0,
      rawText: selectedCandidate.rawText,
      parsedData: selectedCandidate.parsedData,
      status: selectedCandidate.resumeStatus || 'READY',
      createdAt: selectedCandidate.createdAt,
    };
  }, [selectedCandidate]);

  const candidateData = selectedCandidate?.parsedData;

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <Link
            to="/screenings"
            className="p-2 rounded-xl border border-emerald-100 bg-emerald-50/60 hover:bg-emerald-100/60 text-[#174726] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 truncate">
                {loadingScreening ? <Skeleton className="h-6 w-48 inline-block" /> : screening?.name}
              </h1>

              {screening && <ScreeningStatusBadge status={screening.status} />}
            </div>

            <div className="flex items-center gap-2 flex-wrap mt-0.5">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{t.matchResult.targetJd}: <strong>{screening?.jdTitle}</strong></span>
              </p>

              {screening?.jdId && (
                <button
                  type="button"
                  onClick={() => setIsJdModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 transition-colors cursor-pointer shadow-2xs"
                  title={t.jdModal.quickView}
                >
                  <Eye className="w-3 h-3 text-[#1d522e]" />
                  <span>{t.jdModal.quickView}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => {
              fetchScreeningInfo();
              fetchResults();
            }}
            title={t.screening.refresh}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {screening?.jdId && (
            <button
              type="button"
              onClick={() => setIsJdModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-full shadow-2xs transition-all cursor-pointer"
            >
              <Briefcase className="w-4 h-4 text-[#1d522e]" />
              <span>{t.jdModal.viewJdBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsImportTalentModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-2xs transition-all cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>{t.screeningDetail.importFromTalentPool}</span>
          </button>

          <button
            onClick={() => setShowUploadZone(!showUploadZone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100/80 text-[#174726] border border-emerald-200 text-xs font-bold rounded-full transition-all cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{t.screening.uploadBatch}</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.screening.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Real-time Task Progress Alert */}
      {activeTaskId && (
        <div className="bg-[#c8eac2]/30 border border-[#1d522e]/30 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-[#1d522e]" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                {t.screening.inProgress}
              </p>
              <p className="text-[11px] text-[#174726]">
                {t.screening.inProgressDesc}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white text-[#174726] text-[11px] font-bold border border-emerald-200 shadow-2xs" aria-live="polite">
            {taskProgress
              ? `${t.batchStatus.progress
                  .replace('{done}', String(taskProgress.done))
                  .replace('{total}', String(taskProgress.total))}${
                  taskProgress.failed > 0
                    ? ` · ${t.batchStatus.progressFailed.replace('{failed}', String(taskProgress.failed))}`
                    : ''
                }`
              : taskStatus || 'RUNNING'}
          </span>
        </div>
      )}

      {/* Batch Upload Section (Expandable) */}
      {showUploadZone && (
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
      )}

      {/* KPI Overview & Screenly Analytics Area Chart (matching template image) */}
      <div className="space-y-4">
        {/* KPI Cards (4 Column Grid) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.totalApplicants}
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-slate-900">
                {screening?.totalResumes || totalElements}
              </span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.shortlisted}
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-emerald-700">
                {screening?.shortlistedCount || 0}
              </span>
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.avgMatchScore}
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-[#174726]">
                {scoreStats.avg > 0 ? `${scoreStats.avg}%` : 'N/A'}
              </span>
              <TrendingUp className="w-4 h-4 text-[#174726]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.topScore}
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-amber-600">
                {scoreStats.max > 0 ? `${scoreStats.max}%` : 'N/A'}
              </span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
          </div>
        </div>

        {/* Green Area Chart Analytics Card */}
        <ScreeningAnalyticsCard
          items={items}
          scoreStats={scoreStats}
          shortlistedCount={screening?.shortlistedCount}
          totalApplicants={screening?.totalResumes || totalElements}
          onViewMore={() => {
            const tableEl = document.getElementById('candidate-ranking-table');
            if (tableEl) tableEl.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      </div>

      {/* Candidate Ranking & Filter Bar */}
      <div id="candidate-ranking-table" className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Controls Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Decision Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl overflow-x-auto">
            <button
              onClick={() => {
                setDecisionFilter('ALL');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.screening.allApplicants} ({totalElements})
            </button>
            <button
              onClick={() => {
                setDecisionFilter('SHORTLISTED');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'SHORTLISTED' ? 'bg-white text-emerald-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.screening.shortlisted} ({screening?.shortlistedCount || 0})
            </button>
            <button
              onClick={() => {
                setDecisionFilter('REJECTED');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'REJECTED' ? 'bg-white text-rose-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.screening.rejected}
            </button>
            <button
              onClick={() => {
                setDecisionFilter('PENDING');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'PENDING' ? 'bg-white text-slate-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.screening.pendingReview}
            </button>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.screening.searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e]"
              />
            </div>

            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as 'score_desc' | 'score_asc' | 'name_asc');
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 cursor-pointer"
            >
              <option value="score_desc">{t.screeningDetail.scoreDesc}</option>
              <option value="score_asc">{t.screeningDetail.scoreAsc}</option>
              <option value="name_asc">{t.screeningDetail.candidateName}</option>
            </select>

            <select
              value={minScoreFilter !== undefined ? String(minScoreFilter) : ''}
              onChange={(e) => {
                setMinScoreFilter(e.target.value ? parseInt(e.target.value, 10) : undefined);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 cursor-pointer"
            >
              <option value="">{t.screeningDetail.allScores}</option>
              <option value="80">{t.screeningDetail.highScore}</option>
              <option value="60">{t.screeningDetail.fairScore}</option>
              <option value="40">{t.screeningDetail.lowScore}</option>
            </select>
          </div>
        </div>

        {/* Candidate Ranking Table */}
        {loadingItems ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-6 w-12" />
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-32" />
              </div>
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="p-10">
            <EmptyState
              icon={<Users className="w-8 h-8 text-[#1d522e]" />}
              title={t.screening.noCandidatesFound}
              description={t.screening.noCandidatesFoundDesc}
              actionText={t.screening.uploadBatch}
              onAction={() => setShowUploadZone(true)}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs" style={{ minWidth: '780px' }}>
              <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3 w-12 text-center">{t.screening.rank}</th>
                  <th className="py-3 px-3" style={{ minWidth: '180px' }}>{t.screening.candidate}</th>
                  <th className="py-3 px-3 text-center" style={{ minWidth: '100px' }}>{t.screening.matchScore}</th>
                  <th className="py-3 px-3" style={{ minWidth: '160px' }}>{t.screening.matchedSkills}</th>
                  <th className="py-3 px-3 text-center" style={{ minWidth: '140px' }}>{t.screening.decision}</th>
                  <th className="py-3 px-3 text-right" style={{ minWidth: '160px' }}>{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedItems.map((candidate, idx) => {
                  const rank = (page - 1) * pageSize + idx + 1;
                  const score = candidate.score;

                  let scoreBadgeClass = 'bg-slate-100 text-slate-600 border-slate-200';
                  if (score !== undefined && score !== null) {
                    if (score >= 80) {
                      scoreBadgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-black';
                    } else if (score >= 60) {
                      scoreBadgeClass = 'bg-amber-50 text-amber-800 border-amber-200 font-bold';
                    } else {
                      scoreBadgeClass = 'bg-rose-50 text-rose-800 border-rose-200 font-medium';
                    }
                  }

                  return (
                    <tr
                      key={candidate.id}
                      onClick={() => openCandidateDrawer(candidate, 'cv')}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      {/* Rank badge */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            rank === 1
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : rank === 2
                              ? 'bg-slate-200 text-slate-800'
                              : rank === 3
                              ? 'bg-amber-50 text-amber-800'
                              : 'text-slate-500'
                          }`}
                        >
                          {rank}
                        </span>
                      </td>

                      {/* Candidate info */}
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 truncate max-w-[200px]">
                          {candidate.candidateName || t.screening.unnamedCandidate}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                          {candidate.candidateEmail || candidate.originalFilename}
                        </div>
                      </td>

                      {/* Match Score */}
                      <td className="py-3 px-3 text-center">
                        {score !== undefined && score !== null ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs border whitespace-nowrap ${scoreBadgeClass}`}
                          >
                            {score} / 100
                          </span>
                        ) : candidate.resumeStatus === 'FAILED' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-600 border border-rose-200">
                            {t.screening.rejected}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200/80">
                            <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                            {t.common.loading}
                          </span>
                        )}
                      </td>

                      {/* Matched skills tags */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          {candidate.matchedSkills && candidate.matchedSkills.length > 0 ? (
                            candidate.matchedSkills.slice(0, 3).map((skill, sIdx) => (
                              <span
                                key={sIdx}
                                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100 whitespace-nowrap"
                              >
                                {skill}
                              </span>
                            ))
                          ) : score !== undefined && score !== null ? (
                            <span className="text-[11px] text-slate-400 italic">
                              {t.common.none}
                            </span>
                          ) : (
                            <span className="text-[11px] text-amber-600/80 italic flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                              {t.common.loading}
                            </span>
                          )}
                          {(candidate.matchedSkills?.length || 0) > 3 && (
                            <span className="text-[10px] text-slate-400">
                              +{(candidate.matchedSkills?.length || 0) - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Decision Quick Switcher */}
                      <td
                        className="py-3 px-3 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                          <button
                            type="button"
                            onClick={() => handleUpdateDecision(candidate.id, 'SHORTLISTED')}
                            title="Shortlist applicant"
                            className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                              candidate.decision === 'SHORTLISTED'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-500 hover:text-emerald-700'
                            }`}
                          >
                            {t.screening.shortlistBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateDecision(candidate.id, 'REJECTED')}
                            title="Reject applicant"
                            className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                              candidate.decision === 'REJECTED'
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'text-slate-500 hover:text-rose-700'
                            }`}
                          >
                            {t.screening.rejectBtn}
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCandidateDrawer(candidate, 'cv');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t.screening.viewCv}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCandidateDrawer(candidate, 'match');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#c8eac2]/40 hover:text-[#174726] text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t.screening.aiScore}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              {t.screening.showing} {displayedItems.length} {t.screening.of} {totalElements} {t.screening.applicants}
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="font-semibold text-slate-800">
                {t.screening.page} {page} {t.screening.of} {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Candidate Detail Modal - Horizontal Card (Thẻ chiều ngang, không mờ background) */}
      {selectedCandidate && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 lg:p-8 sm:pl-[240px] md:pl-[270px] lg:pl-[280px] bg-slate-900/35 animate-in fade-in duration-150">
            <div
              className="absolute inset-0"
              onClick={() => setSelectedCandidate(null)}
            />

            <div className="relative w-full max-w-5xl xl:max-w-6xl max-h-[88vh] bg-white rounded-2xl md:rounded-3xl shadow-2xl border border-slate-200/90 z-10 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="p-5 md:px-7 md:py-4.5 border-b border-slate-100 bg-slate-50/80 shrink-0">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Left: Candidate Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-base md:text-lg font-bold text-slate-900 truncate leading-normal">
                        {selectedCandidate.candidateName || selectedCandidate.originalFilename}
                      </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        selectedCandidate.decision === 'SHORTLISTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedCandidate.decision === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {selectedCandidate.decision === 'SHORTLISTED'
                        ? t.screeningDetail.shortlistedStatus
                        : selectedCandidate.decision === 'REJECTED'
                        ? t.screeningDetail.rejectedStatus
                        : t.screeningDetail.pendingStatus}
                    </span>
                    {selectedCandidate.score !== undefined && selectedCandidate.score !== null && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#c8eac2] text-[#174726]">
                        {selectedCandidate.score}% {t.screening.matchScore}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {selectedCandidate.candidateEmail || t.common.notSpecified} • File: {selectedCandidate.originalFilename}
                  </p>
                </div>

                {/* Right: Actions (Fullscreen & Close) */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setIsResumeModalOpen(true)}
                    title="Open Fullscreen View"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:text-[#174726] bg-white hover:bg-emerald-50 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{t.common.fullscreen}</span>
                  </button>
                  <button
                    onClick={() => setSelectedCandidate(null)}
                    title="Close"
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Sub-header Bar: Navigation Tabs & Recruiter Decision in one row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-200/60">
                {/* Navigation Tabs */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDrawerTab('cv')}
                    className={`flex items-center gap-1.5 py-1.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      drawerTab === 'cv'
                        ? 'bg-white text-[#174726] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{t.screening.cvContent}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('match')}
                    className={`flex items-center gap-1.5 py-1.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      drawerTab === 'match'
                        ? 'bg-white text-[#174726] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.screening.aiMatchAnalysis}</span>
                  </button>
                </div>

                {/* Recruiter Quick Decision */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">
                    {t.screening.decision}:
                  </span>
                  <div className="inline-flex items-center p-0.5 bg-slate-200/60 rounded-xl">
                    <button
                      type="button"
                      onClick={() => handleUpdateDecision(selectedCandidate.id, 'SHORTLISTED')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedCandidate.decision === 'SHORTLISTED'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-emerald-700'
                      }`}
                    >
                      {t.screening.shortlistBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdateDecision(selectedCandidate.id, 'REJECTED')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedCandidate.decision === 'REJECTED'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-rose-700'
                      }`}
                    >
                      {t.screening.rejectBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdateDecision(selectedCandidate.id, 'PENDING')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        selectedCandidate.decision === 'PENDING'
                          ? 'bg-slate-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.screening.resetBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
              {/* TAB 1: CV CONTENT */}
              {drawerTab === 'cv' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  {/* Profile Summary Card */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{t.screening.profileOverview}</span>
                      <button
                        onClick={() => setIsResumeModalOpen(true)}
                        className="text-[11px] text-[#174726] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>{t.common.viewFullscreen}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">{t.screening.totalExperience}</span>
                        <p className="font-bold text-slate-800 mt-0.5">
                          {formatExperience(candidateData?.totalYearsExperience, lang, t)}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">{t.screening.educationLevel}</span>
                        <p className="font-bold text-slate-800 mt-0.5">
                          {candidateData?.highestEducationLevel || t.common.notSpecified}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* CV Sub Navigation Tabs */}
                  <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto text-xs font-semibold text-slate-600">
                    <button
                      type="button"
                      onClick={() => setCvSubTab('experience')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'experience' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      {t.screening.experienceTab} ({candidateData?.experience?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('projects')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'projects' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      {t.screening.projectsTab} ({candidateData?.projects?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('skills')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'skills' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      {t.screening.skillsTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('education')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'education' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      {t.screening.educationTab} ({candidateData?.education?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('raw')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'raw' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      {t.screening.rawTextTab}
                    </button>
                  </div>

                  {/* Work Experience Tab */}
                  {cvSubTab === 'experience' && (
                    <div className="space-y-3">
                      {!candidateData?.experience || candidateData.experience.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-4 text-center">{t.screening.noExperience}</p>
                      ) : (
                        candidateData.experience.map((exp, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="text-xs font-bold text-slate-900">{exp.title || t.common.position}</h4>
                                <p className="text-[11px] font-semibold text-[#174726]">{exp.company || t.common.company}</p>
                              </div>
                              <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-50 border border-slate-100 shrink-0">
                                {exp.startDate || ''} - {exp.endDate || t.common.present}
                              </span>
                            </div>

                            {exp.description && (
                              <p className="text-xs text-slate-600 leading-relaxed font-normal whitespace-pre-line">
                                {exp.description}
                              </p>
                            )}

                            {exp.technologies && exp.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {exp.technologies.map((t, tIdx) => (
                                  <span key={tIdx} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Projects Tab */}
                  {cvSubTab === 'projects' && (
                    <div className="space-y-3">
                      {!candidateData?.projects || candidateData.projects.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-4 text-center">{t.screening.noProjects}</p>
                      ) : (
                        candidateData.projects.map((proj, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <Code2 className="w-3.5 h-3.5 text-[#174726]" />
                              <span>{proj.name}</span>
                            </h4>

                            {proj.description && (
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {proj.description}
                              </p>
                            )}

                            {proj.technologies && proj.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {proj.technologies.map((t, tIdx) => (
                                  <span key={tIdx} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Skills Tab */}
                  {cvSubTab === 'skills' && (
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
                      {candidateData?.skills?.languages && candidateData.skills.languages.length > 0 && (
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.languages}</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.languages.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-[#174726] border border-emerald-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {candidateData?.skills?.frameworks && candidateData.skills.frameworks.length > 0 && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.frameworks}</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.frameworks.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {candidateData?.skills?.databases && candidateData.skills.databases.length > 0 && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.databases}</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.databases.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {candidateData?.skills?.tools && candidateData.skills.tools.length > 0 && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.tools}</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.tools.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Education Tab */}
                  {cvSubTab === 'education' && (
                    <div className="space-y-3">
                      {!candidateData?.education || candidateData.education.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-4 text-center">{t.screening.noEducation}</p>
                      ) : (
                        candidateData.education.map((edu, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                <GraduationCap className="w-4 h-4 text-[#174726]" />
                                <span>{edu.school || 'University'}</span>
                              </h4>
                              {(edu.startYear || edu.endYear) && (
                                <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded-md bg-slate-50">
                                  {edu.startYear || ''} - {edu.endYear || ''}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 font-medium">
                              {edu.degree || ''} {edu.major ? `• ${edu.major}` : ''}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Raw Text Tab */}
                  {cvSubTab === 'raw' && (
                    <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.rawTextTab}</span>
                        <button
                          onClick={() => {
                            if (selectedCandidate.rawText) {
                              navigator.clipboard.writeText(selectedCandidate.rawText);
                              toast.success(t.common.copied);
                            }
                          }}
                          className="text-[11px] text-[#174726] font-semibold hover:underline"
                        >
                          {t.common.copyText}
                        </button>
                      </div>
                      <div className="max-h-80 overflow-y-auto p-3 rounded-xl bg-slate-50 text-[11px] text-slate-700 font-mono whitespace-pre-wrap leading-relaxed border border-slate-200/60">
                        {selectedCandidate.rawText || t.screening.noRawText}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: MATCH ANALYSIS */}
              {drawerTab === 'match' && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  {/* Match Score & 4 Components Breakdown */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        {t.screening.scoreBreakdown}
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        {t.screening.scoreBreakdownDesc}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-6 items-center">
                      <div className="shrink-0 flex justify-center">
                        <ScoreCircle
                          score={selectedCandidate.score || 0}
                          size={120}
                          strokeWidth={8}
                        />
                      </div>

                      <div className="flex-1 w-full">
                        <ScoreBreakdownBars
                          breakdown={selectedCandidate.breakdown?.scoreBreakdown}
                          weightsUsed={selectedCandidate.breakdown?.weightsUsed}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Skills Comparison (Matched, Partial, Missing) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      {t.screening.skillsAlignment}
                    </h3>
                    <SkillsComparisonColumns
                      matchedSkills={selectedCandidate.matchedSkills || []}
                      partialSkills={selectedCandidate.partialSkills || []}
                      missingSkills={selectedCandidate.missingSkills || []}
                    />
                  </div>

                  {/* AI Assessment & Summary */}
                  {selectedCandidate.summary && (
                    <div className="space-y-2">
                      <AiExplanationCard
                        explanation={{
                          summary: selectedCandidate.summary,
                          suggestions: [],
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Recruiter Evaluation Note Card (Always visible at bottom) */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#174726]" />
                    <span>{t.screening.evaluationNotes}</span>
                  </label>
                  <button
                    type="button"
                    disabled={isSavingNote}
                    onClick={handleSaveNote}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1d522e] hover:bg-[#174726] text-white text-[11px] font-bold rounded-lg shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingNote ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                    <span>{t.screening.saveNote}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={candidateNote}
                  onChange={(e) => setCandidateNote(e.target.value)}
                  placeholder={t.screening.notePlaceholder}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>
      </Portal>
      )}

      {/* Fullscreen Parsed Resume Modal */}
      <ParsedResumeModal
        isOpen={isResumeModalOpen}
        resume={resumeModalData}
        onClose={() => setIsResumeModalOpen(false)}
      />

      {/* Job Description Modal */}
      <JobDescriptionModal
        isOpen={isJdModalOpen}
        onClose={() => setIsJdModalOpen(false)}
        jdId={screening?.jdId}
      />

      {/* Import from Talent Pool Modal */}
      <ImportTalentModal
        isOpen={isImportTalentModalOpen}
        onClose={() => setIsImportTalentModalOpen(false)}
        screeningId={screeningId}
        existingResumeIds={existingResumeIds}
        onSuccess={(batchTaskId) => {
          if (batchTaskId) {
            setActiveTaskId(batchTaskId);
            setIsUploading(true);
          }
          fetchScreeningInfo();
          fetchResults();
        }}
      />
    </div>
  );
};

export default ScreeningDetailPage;
