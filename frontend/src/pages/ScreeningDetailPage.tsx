import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Users,
  Briefcase,
  UploadCloud,
  Loader2,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';

import { toast } from 'sonner';
import { screeningService } from '../services';
import type {
  ScreeningResponse,
  ScreeningItemResponse,
  ScreeningDecision,
  ResumeResponse,
  TaskResponse,
} from '../types';
import { Skeleton } from '../common';
import { ParsedResumeModal } from '../components/Resume';
import { JobDescriptionModal } from '../components/JD';
import {
  ImportTalentModal,
  ScreeningStatusBadge,
  BatchUploadPanel,
  ScreeningKpiSection,
  CandidateRankingTable,
  CandidateDetailDrawer,
} from '../components/Screening';
import type { CandidateCvSubTab, CandidateDrawerTab, RankingSortOption } from '../components/Screening';

import { useLanguageStore } from '../store';
import { useTaskPolling } from '../hooks';

export const ScreeningDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const screeningId = id ? parseInt(id, 10) : 0;
  const { t } = useLanguageStore();

  // Screening header & results state
  const [screening, setScreening] = useState<ScreeningResponse | null>(null);
  const [items, setItems] = useState<ScreeningItemResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingScreening, setLoadingScreening] = useState(true);
  const [loadingItems, setLoadingItems] = useState(true);
  const [isTogglingBlind, setIsTogglingBlind] = useState(false);

  // Pagination & filter state
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<ScreeningDecision | 'ALL'>('ALL');
  const [sortOption, setSortOption] = useState<RankingSortOption>('score_desc');
  const [minScoreFilter, setMinScoreFilter] = useState<number | undefined>(undefined);

  // Batch Upload state
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [showUploadZone, setShowUploadZone] = useState(false);

  // Candidate Detail Drawer state
  const [selectedCandidate, setSelectedCandidate] = useState<ScreeningItemResponse | null>(null);
  const [drawerTab, setDrawerTab] = useState<CandidateDrawerTab>('cv');
  const [cvSubTab, setCvSubTab] = useState<CandidateCvSubTab>('experience');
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

  // Khi batch task kết thúc: thông báo một lần, tắt polling, tải lại dữ liệu
  const handleTaskFinished = useCallback((task: TaskResponse) => {
    if (task.status === 'DONE') {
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
    } else {
      toast.error(task.errorMessage || 'Batch processing encountered errors');
    }
    setActiveTaskId(null);
    setIsUploading(false);
    fetchScreeningInfo();
    fetchResults();
  }, [fetchScreeningInfo, fetchResults, t.batchStatus.partialToast]);

  // G48: theo dõi batch task bằng React Query (refetchInterval, tự dừng khi DONE/FAILED)
  const { data: activeTask } = useTaskPolling(activeTaskId, { onFinished: handleTaskFinished });
  const taskStatus = activeTask?.status ?? null;
  const taskProgress =
    activeTask?.progressTotal != null
      ? {
          done: activeTask.progressDone ?? 0,
          failed: activeTask.progressFailed ?? 0,
          total: activeTask.progressTotal,
        }
      : null;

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

  // N11: bật/tắt sàng lọc ẩn danh. Backend che thông tin, nên tải lại kết quả sau khi đổi.
  const handleToggleBlindMode = async () => {
    if (!screening) return;
    const enabled = !screening.blindMode;
    setIsTogglingBlind(true);
    try {
      const updated = await screeningService.updateBlindMode(screeningId, enabled);
      setScreening(updated);
      setSelectedCandidate(null);
      setIsResumeModalOpen(false);
      if (enabled && sortOption === 'name_asc') setSortOption('score_desc');
      await fetchResults();
      toast.success(enabled ? t.blindMode.enabledToast : t.blindMode.disabledToast);
    } catch {
      toast.error(t.blindMode.failed);
    } finally {
      setIsTogglingBlind(false);
    }
  };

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
  // useCallback: truyền vào CandidateRankingTable (React.memo) nên cần giữ tham chiếu ổn định (G48)
  const handleUpdateDecision = useCallback(async (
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

      // Cập nhật drawer nếu đang mở đúng ứng viên này (functional update: không phụ thuộc selectedCandidate)
      setSelectedCandidate((prev) =>
        prev && prev.id === candidateId ? { ...prev, decision: updated.decision } : prev
      );

      fetchScreeningInfo();
      toast.success(`Candidate marked as ${newDecision}`);
    } catch {
      toast.error('Failed to update decision');
    }
  }, [screeningId, fetchScreeningInfo]);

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
  const openCandidateDrawer = useCallback((
    candidate: ScreeningItemResponse,
    defaultTab: CandidateDrawerTab = 'cv'
  ) => {
    setSelectedCandidate(candidate);
    setDrawerTab(defaultTab);
    setCvSubTab('experience');
    setCandidateNote(candidate.note || '');
  }, []);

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

          {screening && (
            <button
              type="button"
              onClick={handleToggleBlindMode}
              disabled={isTogglingBlind}
              role="switch"
              aria-checked={screening.blindMode}
              title={t.blindMode.hint}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full border transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait ${
                screening.blindMode
                  ? 'bg-slate-800 hover:bg-slate-900 text-white border-slate-800'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {isTogglingBlind ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : screening.blindMode ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
              <span>{t.blindMode.label}</span>
            </button>
          )}

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.screening.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* N11: nhắc rằng đang ẩn danh */}
      {screening?.blindMode && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs text-slate-700" role="status">
          <EyeOff className="w-4 h-4 text-slate-500 shrink-0" />
          <span>{t.blindMode.banner}</span>
        </div>
      )}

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
        <BatchUploadPanel
          uploadFiles={uploadFiles}
          setUploadFiles={setUploadFiles}
          isUploading={isUploading}
          handleFileChange={handleFileChange}
          removeFile={removeFile}
          handleBatchUpload={handleBatchUpload}
          setShowUploadZone={setShowUploadZone}
          setIsImportTalentModalOpen={setIsImportTalentModalOpen}
        />
      )}

      {/* KPI Overview & Screenly Analytics Area Chart (matching template image) */}
      <ScreeningKpiSection
        screening={screening}
        items={items}
        totalElements={totalElements}
        scoreStats={scoreStats}
      />

      {/* Candidate Ranking & Filter Bar */}
      <CandidateRankingTable
        screening={screening}
        displayedItems={displayedItems}
        loadingItems={loadingItems}
        totalElements={totalElements}
        totalPages={totalPages}
        page={page}
        pageSize={pageSize}
        setPage={setPage}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        decisionFilter={decisionFilter}
        setDecisionFilter={setDecisionFilter}
        sortOption={sortOption}
        setSortOption={setSortOption}
        minScoreFilter={minScoreFilter}
        setMinScoreFilter={setMinScoreFilter}
        setShowUploadZone={setShowUploadZone}
        openCandidateDrawer={openCandidateDrawer}
        handleUpdateDecision={handleUpdateDecision}
      />

      {/* Candidate Detail Modal - Horizontal Card (Thẻ chiều ngang, không mờ background) */}
      {selectedCandidate && (
        <CandidateDetailDrawer
          selectedCandidate={selectedCandidate}
          setSelectedCandidate={setSelectedCandidate}
          drawerTab={drawerTab}
          setDrawerTab={setDrawerTab}
          cvSubTab={cvSubTab}
          setCvSubTab={setCvSubTab}
          candidateNote={candidateNote}
          setCandidateNote={setCandidateNote}
          isSavingNote={isSavingNote}
          handleSaveNote={handleSaveNote}
          handleUpdateDecision={handleUpdateDecision}
          setIsResumeModalOpen={setIsResumeModalOpen}
        />
      )}

      {/* Fullscreen Parsed Resume Modal */}
      <ParsedResumeModal
        isOpen={isResumeModalOpen && !selectedCandidate?.blinded}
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
