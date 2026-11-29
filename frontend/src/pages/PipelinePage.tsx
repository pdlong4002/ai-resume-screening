import React, { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, SquareKanban, BarChart3, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { jdService, pipelineService } from '../services';
import type { ApplicationSource, JobApplicationResponse, JobApplicationStatus, RejectionReason } from '../types';
import { useLanguageStore } from '../store';
import { Button, Card, EmptyState, Input, PageHeader, Select, Skeleton } from '../ui';
import { ImportTalentModal } from '../components/Screening';
import { allCards, CandidateRecommendationsCard, JobHiringPanel, PipelineBoard, PipelineCardDrawer, pipelineKey, RecruitmentReportCard, usePipelineMove, wantsOfferForm, type DrawerIntent } from '../components/Pipeline';

const SOURCES: ApplicationSource[] = ['APPLICATION', 'SCREENING', 'TALENT_POOL'];

const nameOf = (card: JobApplicationResponse) =>
  card.candidateName && card.candidateName !== 'N/A' ? card.candidateName : card.resumeFilename || '—';

/**
 * N18e (G107): trang Tuyển dụng của recruiter: bảng pipeline của một tin tuyển dụng.
 * Tin đang xem nằm trên URL (?jd=12) để link từ trang khác mở thẳng đúng bảng.
 */
export const PipelinePage: React.FC = () => {
  const { t } = useLanguageStore();
  const tp = t.pipelinePage;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [source, setSource] = useState<ApplicationSource | ''>('');
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());
  const [openCardId, setOpenCardId] = useState<number | null>(null);
  const [drawerIntent, setDrawerIntent] = useState<DrawerIntent>(null);
  const [announcement, setAnnouncement] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [showClosed, setShowClosed] = useState(false);
  // Mục Đã loại ẩn mặc định cho gọn; Đã tuyển hiện mặc định (ít người, là chỗ thả để ghi nhận tuyển)
  const [showRejected, setShowRejected] = useState(false);
  const [showHired, setShowHired] = useState(true);
  const [addNonce, setAddNonce] = useState(0);

  const jdsQuery = useQuery({ queryKey: ['jds', 'mine'], queryFn: () => jdService.getMyJobDescriptions() });
  const jds = useMemo(() => jdsQuery.data ?? [], [jdsQuery.data]);

  // Tin đang xem: ?jd= nếu là tin của mình, không thì tin đang mở đầu tiên, không thì tin đầu tiên (không setState trong effect)
  const jdId = useMemo(() => {
    const fromUrl = Number(searchParams.get('jd'));
    if (fromUrl && jds.some((j) => j.id === fromUrl)) return fromUrl;
    return (jds.find((j) => j.status !== 'CLOSED') ?? jds[0])?.id ?? 0;
  }, [jds, searchParams]);

  const boardQuery = useQuery({
    queryKey: pipelineKey(jdId),
    queryFn: () => pipelineService.getBoard(jdId),
    enabled: jdId > 0,
  });
  const board = boardQuery.data;
  // N32: tin đã đóng → bảng chỉ xem
  const selectedJd = jds.find((j) => j.id === jdId);
  const jdClosed = selectedJd?.status === 'CLOSED';
  // N34: số người đã tuyển của tin (cột Đã tuyển)
  const hiredCount = board?.columns.find((c) => c.status === 'HIRED')?.cards.length ?? 0;
  const rejectedCount = board?.columns.find((c) => c.status === 'REJECTED')?.cards.length ?? 0;
  const cards = useMemo(() => allCards(board), [board]);
  const openCard = cards.find((c) => c.id === openCardId) ?? null;

  const move = usePipelineMove(jdId);

  // Kéo-thả và "Chuyển sang…" trên bảng: bảng không nằm trong dialog nên lỗi báo bằng toast
  const moveFromBoard = useCallback(
    async (card: JobApplicationResponse, target: JobApplicationStatus) => {
      // F23: hủy người đã tuyển phải qua bước chọn lý do: mở ngăn kéo với phần lý do mở sẵn
      if (card.status === 'HIRED' && target === 'REJECTED') {
        setDrawerIntent('reject');
        setOpenCardId(card.id);
        return;
      }
      // F24: ứng viên có tài khoản sang Offer = gửi offer: mở form, gửi xong thẻ mới đổi cột
      if (wantsOfferForm(card, target)) {
        setDrawerIntent('offer');
        setOpenCardId(card.id);
        return;
      }
      setBusyIds((prev) => new Set(prev).add(card.id));
      try {
        await move(card.id, target);
        setAnnouncement(tp.moved.replace('{name}', nameOf(card)).replace('{stage}', tp.stages[target]));
      } catch {
        toast.error(tp.moveFailed);
      } finally {
        setBusyIds((prev) => {
          const next = new Set(prev);
          next.delete(card.id);
          return next;
        });
      }
    },
    [move, tp],
  );

  // Ngăn kéo tự báo lỗi tại chỗ: ném lỗi lên cho nó
  const moveFromDrawer = useCallback(
    async (applicationId: number, target: JobApplicationStatus, reason?: RejectionReason, message?: string) => {
      await move(applicationId, target, reason, message);
    },
    [move],
  );

  const visible = useCallback(
    (card: JobApplicationResponse) => {
      if (source && card.source !== source) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return [card.candidateName, card.candidateEmail, card.resumeFilename, ...(card.resumeSkills ?? [])]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    },
    [search, source],
  );

  if (jdsQuery.isLoading) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={t.common.loading}>
        <Skeleton className="h-16" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (jds.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={tp.title} description={tp.lead} />
        <EmptyState
          icon={<SquareKanban className="size-6" />}
          title={tp.noJobs}
          description={tp.noJobsHint}
          action={<Button onClick={() => navigate('/jobs')}>{tp.createJob}</Button>}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={tp.title}
        description={tp.lead}
        actions={
          <>
          <Button
            variant="secondary"
            leftIcon={<UserPlus className="size-4" aria-hidden="true" />}
            disabled={!jdId || jdClosed}
            aria-expanded={showSuggest}
            onClick={() => setShowSuggest((v) => !v)}
          >
            {showSuggest ? t.recommendations.hide : t.recommendations.show}
          </Button>
          <Button
            variant="secondary"
            leftIcon={<BarChart3 className="size-4" aria-hidden="true" />}
            disabled={!jdId}
            aria-expanded={showReport}
            onClick={() => setShowReport((v) => !v)}
          >
            {showReport ? t.recruitmentReport.hide : t.recruitmentReport.button}
          </Button>
          <Button
            leftIcon={<Plus className="size-4" aria-hidden="true" />}
            disabled={!board || jdClosed}
            onClick={() => {
              setAddNonce((n) => n + 1);
              setAddOpen(true);
            }}
          >
            {tp.addCandidates}
          </Button>
          </>
        }
      />

      {jdClosed && (
        <p role="status" className="rounded-control border border-line bg-surface-muted px-4 py-2.5 text-sm text-ink-soft">
          {t.closeJob.readOnlyBanner}
        </p>
      )}

      {/* N34 + N30C: tiến độ tuyển (cần tuyển N) và các đợt lọc của tin */}
      {selectedJd && board && <JobHiringPanel key={selectedJd.id} jd={selectedJd} hired={hiredCount} closed={jdClosed} />}

      {/* N24: báo cáo tuyển dụng của tin đang chọn */}
      {showReport && jdId > 0 && <RecruitmentReportCard key={jdId} jdId={jdId} />}
      {/* N26: ứng viên gợi ý cho tin đang chọn */}
      {showSuggest && jdId > 0 && !jdClosed && <CandidateRecommendationsCard key={jdId} jdId={jdId} />}

      <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-end">
        <Select
          label={tp.job}
          containerClassName="md:w-80"
          value={String(jdId)}
          onChange={(e) => {
            setOpenCardId(null);
            setSearchParams({ jd: e.target.value }, { replace: true });
          }}
          options={jds
            .filter((j) => showClosed || j.status !== 'CLOSED' || j.id === jdId)
            .map((j) => ({
              value: String(j.id),
              label:
                tp.jobOption.replace('{title}', j.title).replace('{count}', String(j.applicationsCount ?? 0)) +
                (j.status === 'CLOSED' ? ` · ${t.closeJob.closedTag}` : ''),
            }))}
        />
        <label className="inline-flex cursor-pointer items-center gap-2 pb-2.5 text-sm text-ink-soft">
          <input type="checkbox" className="size-4 accent-brand-700" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
          {t.closeJob.showClosed}
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 pb-2.5 text-sm text-ink-soft">
          <input type="checkbox" className="size-4 accent-brand-700" checked={showHired} onChange={(e) => setShowHired(e.target.checked)} />
          {tp.showHired.replace('{count}', String(hiredCount))}
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 pb-2.5 text-sm text-ink-soft">
          <input type="checkbox" className="size-4 accent-brand-700" checked={showRejected} onChange={(e) => setShowRejected(e.target.checked)} />
          {tp.showRejected.replace('{count}', String(rejectedCount))}
        </label>
        <Input
          label={tp.search}
          containerClassName="flex-1"
          leftIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={tp.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label={tp.source}
          containerClassName="md:w-52"
          value={source}
          placeholder={tp.allSources}
          onChange={(e) => setSource(e.target.value as ApplicationSource | '')}
          options={SOURCES.map((s) => ({ value: s, label: tp.sources[s] }))}
        />
      </Card>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {boardQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3" role="status" aria-label={t.common.loading}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : boardQuery.isError || !board ? (
        <EmptyState
          icon={<SquareKanban className="size-6" />}
          title={tp.loadFailed}
          action={
            <Button variant="secondary" onClick={() => boardQuery.refetch()}>
              {tp.retry}
            </Button>
          }
        />
      ) : (
        <PipelineBoard
          readOnly={jdClosed}
          showHired={showHired}
          showRejected={showRejected}
          board={board}
          visible={visible}
          busyIds={busyIds}
          onOpen={(c) => {
            setDrawerIntent(null);
            setOpenCardId(c.id);
          }}
          onOpenOffer={(c) => {
            setDrawerIntent('offer');
            setOpenCardId(c.id);
          }}
          onMove={moveFromBoard}
        />
      )}

      <PipelineCardDrawer
        card={openCard}
        jdId={jdId}
        onClose={() => {
          setOpenCardId(null);
          setDrawerIntent(null);
        }}
        onMove={moveFromDrawer}
        intent={drawerIntent}
      />

      <ImportTalentModal
        key={addNonce}
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        existingResumeIds={cards.map((c) => c.resumeId)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) })}
        importer={async (ids) => {
          const results = await pipelineService.addFromTalentPool(jdId, ids);
          const added = results.filter((r) => r.outcome === 'ADDED').length;
          return { added, skipped: results.length - added };
        }}
        title={tp.addTitle}
        subtitle={tp.addSubtitle}
        submitLabel={tp.addButton}
        successMessage={(count) => tp.addSuccess.replace('{count}', String(count))}
        noneMessage={tp.addNone}
        skippedMessage={(count) => tp.addSkipped.replace('{count}', String(count))}
      />
    </div>
  );
};

export default PipelinePage;
