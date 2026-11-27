import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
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
  Columns3,
} from 'lucide-react';

import { toast } from 'sonner';
import { pipelineService, screeningService } from '../services';
import type {
  ScreeningResponse,
  ScreeningItemResponse,
  ScreeningDecision,
  ResumeResponse,
  TaskResponse,
  ScreeningStatsResponse,
  PageResponse,
} from '../types';
import { Badge, Button, Card, cn, ConfirmDialog, IconButton, PageHeader, Toggle } from '../ui';
import { ParsedResumeModal } from '../components/Resume';
import { JobDescriptionModal } from '../components/JD';
import {
  ImportTalentModal,
  ScreeningStatusBadge,
  BatchUploadPanel,
  ScreeningKpiSection,
  CandidateRankingTable,
  CandidateDetailDrawer,
  CandidateCompareModal,
  MAX_COMPARE,
  ScreeningNextStepCard,
} from '../components/Screening';
import type { CandidateCvSubTab, CandidateDrawerTab, RankingSortOption } from '../components/Screening';

import { useLanguageStore } from '../store';
import { useTaskPolling } from '../hooks';

export const ScreeningDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const screeningId = id ? parseInt(id, 10) : 0;
  const { t } = useLanguageStore();

  // Screening header & results state
  const queryClient = useQueryClient();
  const [isTogglingBlind, setIsTogglingBlind] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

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
  const [fileError, setFileError] = useState<string | null>(null);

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

  // N4: chọn 2–3 ứng viên để so sánh (giữ khi đổi trang/bộ lọc)
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const toggleCompare = useCallback((candidateId: number) => {
    setCompareIds((prev) =>
      prev.includes(candidateId)
        ? prev.filter((x) => x !== candidateId)
        : prev.length >= MAX_COMPARE
          ? prev
          : [...prev, candidateId],
    );
  }, []);

  // N18 (G109): đưa người đã Shortlist sang bảng Tuyển dụng (phiên ẩn danh: hỏi xác nhận trước)
  const [movingToPipelineId, setMovingToPipelineId] = useState<number | null>(null);
  const [confirmPipeline, setConfirmPipeline] = useState<ScreeningItemResponse | null>(null);

  // Import from Talent Pool Modal state
  const [isImportTalentModalOpen, setIsImportTalentModalOpen] = useState(false);
  const [importNonce, setImportNonce] = useState(0);
  // Dữ liệu server qua React Query (trước là useEffect + setState, gây cảnh báo set-state-in-effect)
  const infoKey = ['screenings', screeningId, 'info'];
  const infoQuery = useQuery({
    queryKey: infoKey,
    enabled: screeningId > 0,
    queryFn: async () => {
      const [screeningData, statsData] = await Promise.all([
        screeningService.getScreeningById(screeningId),
        // N15: thống kê cả phiên; lỗi thống kê không làm hỏng trang
        screeningService.getScreeningStats(screeningId).catch(() => null),
      ]);
      return { screening: screeningData, stats: statsData as ScreeningStatsResponse | null };
    },
  });
  const screening: ScreeningResponse | null = infoQuery.data?.screening ?? null;
  const stats = infoQuery.data?.stats ?? null;
  const loadingScreening = infoQuery.isLoading;

  const sortParams =
    sortOption === 'score_asc'
      ? { sort: 'score', direction: 'asc' as const }
      : sortOption === 'name_asc'
        ? { sort: 'candidateName', direction: 'asc' as const }
        : { sort: 'score', direction: 'desc' as const };
  const resultsKey = ['screenings', screeningId, 'results', page, pageSize, sortOption, decisionFilter, minScoreFilter];
  const resultsQuery = useQuery({
    queryKey: resultsKey,
    enabled: screeningId > 0,
    placeholderData: keepPreviousData,
    queryFn: () =>
      screeningService.getScreeningResults(screeningId, {
        page,
        size: pageSize,
        ...sortParams,
        decision: decisionFilter !== 'ALL' ? decisionFilter : undefined,
        minScore: minScoreFilter,
      }),
  });
  const items = useMemo(() => resultsQuery.data?.items ?? [], [resultsQuery.data]);
  const totalElements = resultsQuery.data?.totalElements ?? 0;
  const totalPages = resultsQuery.data?.totalPages || 1;
  const loadingItems = resultsQuery.isLoading;
  const existingResumeIds = useMemo(() => items.map((i) => i.resumeId), [items]);

  // Lỗi tải dữ liệu: chỉ toast (không đổi state)
  useEffect(() => {
    if (infoQuery.isError) toast.error(t.screeningDetailPage.loadFailed);
  }, [infoQuery.isError, t.screeningDetailPage.loadFailed]);
  useEffect(() => {
    if (resultsQuery.isError) toast.error(t.screeningDetailPage.resultsFailed);
  }, [resultsQuery.isError, t.screeningDetailPage.resultsFailed]);

  // Tải lại = đánh dấu query cũ (giữ tên hàm cũ cho các chỗ gọi)
  const fetchScreeningInfo = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['screenings', screeningId, 'info'] }),
    [queryClient, screeningId],
  );
  const fetchResults = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['screenings', screeningId, 'results'] }),
    [queryClient, screeningId],
  );
  /** Sửa một ứng viên ngay trong cache của trang hiện tại (đổi quyết định, ghi chú). */
  const patchItem = useCallback(
    (itemId: number, patch: Partial<ScreeningItemResponse>) =>
      queryClient.setQueriesData<PageResponse<ScreeningItemResponse>>(
        { queryKey: ['screenings', screeningId, 'results'] },
        (prev) => (prev ? { ...prev, items: prev.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) } : prev),
      ),
    [queryClient, screeningId],
  );

  // Bảng xếp hạng không nằm trong dialog nên báo bằng toast; hộp xác nhận ẩn danh đóng trước khi toast
  const moveToPipeline = useCallback(async (candidate: ScreeningItemResponse) => {
    setConfirmPipeline(null);
    setMovingToPipelineId(candidate.id);
    try {
      const [result] = await pipelineService.moveScreeningItems(screeningId, [candidate.id]);
      if (result?.outcome === 'ADDED') toast.success(t.applicationPipeline.moved);
      else if (result?.outcome === 'ALREADY_IN_PIPELINE') toast.info(t.applicationPipeline.movedAlready);
      else toast.error(t.applicationPipeline.moveFailed);
      await fetchResults();
    } catch {
      toast.error(t.applicationPipeline.moveFailed);
    } finally {
      setMovingToPipelineId(null);
    }
  }, [screeningId, fetchResults, t.applicationPipeline]);

  const requestMoveToPipeline = useCallback((candidate: ScreeningItemResponse) => {
    if (screening?.blindMode) setConfirmPipeline(candidate);
    else moveToPipeline(candidate);
  }, [screening?.blindMode, moveToPipeline]);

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
        toast.success(t.candidateDrawer.batchDone);
      }
    } else {
      toast.error(task.errorMessage || t.candidateDrawer.batchFailed);
    }
    setActiveTaskId(null);
    setIsUploading(false);
    fetchScreeningInfo();
    fetchResults();
  }, [fetchScreeningInfo, fetchResults, t.batchStatus.partialToast, t.candidateDrawer.batchDone, t.candidateDrawer.batchFailed]);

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

  // CV còn đang chờ điểm (và không có batch task đang theo dõi): tự làm mới mỗi 3,5 giây
  const hasUnscored =
    !activeTaskId && items.some((item) => (item.score === null || item.score === undefined) && item.resumeStatus !== 'FAILED');
  useQuery({
    queryKey: ['screenings', screeningId, 'autoRefresh'],
    enabled: hasUnscored,
    refetchInterval: hasUnscored ? 3500 : false,
    queryFn: async () => {
      await Promise.all([fetchResults(), fetchScreeningInfo()]);
      return Date.now();
    },
  });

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



  // N11: bật/tắt sàng lọc ẩn danh. Backend che thông tin, nên tải lại kết quả sau khi đổi.
  const handleToggleBlindMode = async () => {
    if (!screening) return;
    const enabled = !screening.blindMode;
    setIsTogglingBlind(true);
    try {
      const updated = await screeningService.updateBlindMode(screeningId, enabled);
      queryClient.setQueryData<{ screening: ScreeningResponse; stats: ScreeningStatsResponse | null }>(infoKey, (prev) =>
        prev ? { ...prev, screening: updated } : prev,
      );
      setSelectedCandidate(null);
      setIsResumeModalOpen(false);
      // N4: bỏ dữ liệu so sánh cũ để không hiện lại tên thật (dù chỉ trong lúc tải lại) sau khi bật ẩn danh
      queryClient.removeQueries({ queryKey: ['screenings', screeningId, 'compare'] });
      if (enabled && sortOption === 'name_asc') setSortOption('score_desc');
      await fetchResults();
      toast.success(enabled ? t.blindMode.enabledToast : t.blindMode.disabledToast);
    } catch {
      toast.error(t.blindMode.failed);
    } finally {
      setIsTogglingBlind(false);
    }
  };

  // Xuất CSV: nút tự hiện vòng xoay, chỉ toast khi lỗi
  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await screeningService.exportScreeningCsv(screeningId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screening-${screeningId}-results.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(t.screeningsList.exportFailed);
    } finally {
      setIsExporting(false);
    }
  };

  // Handle File Input Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      if (selected.length + uploadFiles.length > 50) {
        setFileError(t.candidateDrawer.maxFiles);
        return;
      }
      setFileError(null);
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
      setFileError(t.candidateDrawer.noFiles);
      return;
    }

    setIsUploading(true);
    try {
      const res = await screeningService.uploadBatchResumes(screeningId, uploadFiles);

      toast.success(t.candidateDrawer.uploadAccepted.replace('{count}', String(res.acceptedFiles)));
      setUploadFiles([]);
      setShowUploadZone(false);

      if (res.batchTaskId) {
        setActiveTaskId(res.batchTaskId);
        // Item đã được tạo ngay khi upload: hiện ứng viên mới (đang xử lý) thay vì đợi cả lô chạy xong
        fetchScreeningInfo();
        fetchResults();
      } else {
        setIsUploading(false);
        fetchScreeningInfo();
        fetchResults();
      }
    } catch (err: unknown) {
      setIsUploading(false);
      const msg = err instanceof Error ? err.message : t.candidateDrawer.uploadFailed;
      toast.error(msg);
    }
  };

  // Update candidate decision directly
  // useCallback: truyền vào CandidateRankingTable (React.memo) nên cần giữ tham chiếu ổn định (G48)
  const handleUpdateDecision = useCallback(async (
    candidateId: number,
    newDecision: ScreeningDecision
  ): Promise<boolean> => {
    try {
      const updated = await screeningService.updateItemDecision(
        screeningId,
        candidateId,
        { decision: newDecision }
      );

      patchItem(candidateId, { decision: updated.decision });
      queryClient.invalidateQueries({ queryKey: ['screenings', screeningId, 'compare'] });

      // Cập nhật drawer nếu đang mở đúng ứng viên này (functional update: không phụ thuộc selectedCandidate)
      setSelectedCandidate((prev) =>
        prev && prev.id === candidateId ? { ...prev, decision: updated.decision } : prev
      );

      fetchScreeningInfo();
      return true;
    } catch {
      return false;
    }
  }, [screeningId, fetchScreeningInfo, patchItem, queryClient]);

  // Bảng xếp hạng không nằm trong hộp thoại nên báo lỗi bằng toast
  const handleTableDecision = useCallback(async (candidateId: number, newDecision: ScreeningDecision) => {
    if (!(await handleUpdateDecision(candidateId, newDecision))) toast.error(t.screeningDetailPage.decisionFailed);
  }, [handleUpdateDecision, t.screeningDetailPage.decisionFailed]);

  // Lưu ghi chú: ngăn kéo đang mở nên kết quả hiện tại chỗ, không toast
  const handleSaveNote = async (): Promise<boolean> => {
    if (!selectedCandidate) return false;
    setIsSavingNote(true);
    try {
      const updated = await screeningService.updateItemDecision(screeningId, selectedCandidate.id, { note: candidateNote });
      patchItem(selectedCandidate.id, { note: updated.note });
      setSelectedCandidate((prev) => (prev ? { ...prev, note: updated.note } : null));
      return true;
    } catch {
      return false;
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
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={
          <Link to="/screenings" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t.screeningPage.pageTitle}
          </Link>
        }
        title={loadingScreening ? t.common.loading : screening?.name ?? t.screeningDetailPage.notFound}
        badge={screening && <ScreeningStatusBadge status={screening.status} />}
        description={
          screening && (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Briefcase className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {t.matchResult.targetJd}: <strong className="font-semibold text-ink">{screening.jdTitle}</strong>
              </span>
              {screening.jdId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  leftIcon={<Eye className="size-3.5" aria-hidden="true" />}
                  onClick={() => setIsJdModalOpen(true)}
                >
                  {t.jdModal.quickView}
                </Button>
              )}
            </span>
          )
        }
        actions={
          <>
            <IconButton
              variant="secondary"
              label={t.screening.refresh}
              icon={<RefreshCw className="size-4" aria-hidden="true" />}
              onClick={() => {
                fetchScreeningInfo();
                fetchResults();
              }}
            />
            <Button variant="secondary" leftIcon={<UploadCloud className="size-4" aria-hidden="true" />} onClick={() => setShowUploadZone(!showUploadZone)}>
              {t.screening.uploadBatch}
            </Button>
            <Button variant="secondary" leftIcon={<Users className="size-4" aria-hidden="true" />} onClick={() => {
                setImportNonce((n) => n + 1);
                setIsImportTalentModalOpen(true);
              }}>
              {t.screeningDetail.importFromTalentPool}
            </Button>
            <Button leftIcon={<Download className="size-4" aria-hidden="true" />} loading={isExporting} onClick={handleExportCsv}>
              {t.screening.exportCsv}
            </Button>
          </>
        }
      />

      {/* N30B: lọc xong thì chỉ rõ bước tiếp sang bảng Tuyển dụng */}
      {screening && screening.jdId && (screening.status === 'COMPLETED' || screening.status === 'PARTIAL') && (
        <ScreeningNextStepCard screeningId={screening.id} jdId={screening.jdId} blindMode={!!screening.blindMode} />
      )}

      {/* N11: công tắc ẩn danh + nhắc rằng đang ẩn danh */}
      {screening && (
        <Card className={cn('flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between', screening.blindMode && 'border-brand-300 bg-brand-50')}>
          <Toggle
            checked={screening.blindMode}
            onChange={handleToggleBlindMode}
            disabled={isTogglingBlind}
            label={
              <span className="inline-flex items-center gap-1.5">
                {screening.blindMode ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                {t.blindMode.label}
              </span>
            }
            description={screening.blindMode ? t.blindMode.banner : t.blindMode.hint}
          />
          {isTogglingBlind && <Loader2 className="size-4 animate-spin text-brand-700" aria-hidden="true" />}
        </Card>
      )}

      {/* Tiến độ batch theo thời gian thực */}
      {activeTaskId && (
        <Card role="status" className="flex flex-col gap-3 border-brand-300 bg-brand-50 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Loader2 className="size-5 animate-spin text-brand-700" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-ink">{t.screening.inProgress}</p>
                <p className="text-xs text-ink-soft">{t.screening.inProgressDesc}</p>
              </div>
            </div>
            <Badge tone="brand" className="tabular-nums" aria-live="polite">
              {taskProgress
                ? `${t.batchStatus.progress
                    .replace('{done}', String(taskProgress.done))
                    .replace('{total}', String(taskProgress.total))}${
                    taskProgress.failed > 0
                      ? ` · ${t.batchStatus.progressFailed.replace('{failed}', String(taskProgress.failed))}`
                      : ''
                  }`
                : taskStatus || t.common.loading}
            </Badge>
          </div>
          {taskProgress && taskProgress.total > 0 && (
            <div
              role="progressbar"
              aria-label={t.screening.inProgress}
              aria-valuemin={0}
              aria-valuemax={taskProgress.total}
              aria-valuenow={taskProgress.done}
              className="h-2 w-full overflow-hidden rounded-full bg-brand-100"
            >
              <div
                className="h-full rounded-full bg-brand-600 motion-safe:transition-[width]"
                style={{ width: `${Math.round((taskProgress.done / taskProgress.total) * 100)}%` }}
              />
            </div>
          )}
        </Card>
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
          fileError={fileError}
        />
      )}

      {/* KPI Overview & Screenly Analytics Area Chart (matching template image) */}
      <ScreeningKpiSection screening={screening} stats={stats} totalElements={totalElements} />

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
        handleUpdateDecision={handleTableDecision}
        compareIds={compareIds}
        toggleCompare={toggleCompare}
        onMoveToPipeline={requestMoveToPipeline}
        movingToPipelineId={movingToPipelineId}
      />

      {/* N4: thanh so sánh, dính đáy màn hình khi đã chọn ứng viên */}
      {compareIds.length > 0 && (
        <Card
          role="region"
          aria-label={t.candidateCompare.title}
          className="sticky bottom-4 z-10 flex flex-col gap-2 border-brand-300 bg-brand-50 px-4 py-3 shadow-popover sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col">
            <span className="text-sm font-bold text-ink" aria-live="polite">
              {t.candidateCompare.selected.replace('{count}', String(compareIds.length))}
            </span>
            {compareIds.length < 2 && <span className="text-xs text-ink-soft">{t.candidateCompare.needTwo}</span>}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
              {t.candidateCompare.clear}
            </Button>
            <Button
              size="sm"
              leftIcon={<Columns3 className="size-4" aria-hidden="true" />}
              disabled={compareIds.length < 2}
              onClick={() => setIsCompareOpen(true)}
            >
              {t.candidateCompare.compare}
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={confirmPipeline !== null}
        onClose={() => setConfirmPipeline(null)}
        onConfirm={() => confirmPipeline && moveToPipeline(confirmPipeline)}
        title={t.applicationPipeline.blindTitle}
        message={t.applicationPipeline.blindMessage}
        confirmLabel={t.applicationPipeline.blindConfirm}
      />

      <CandidateCompareModal
        key={compareIds.join(',')}
        open={isCompareOpen && compareIds.length >= 2}
        onClose={() => setIsCompareOpen(false)}
        screeningId={screeningId}
        itemIds={compareIds}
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
        key={importNonce}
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
