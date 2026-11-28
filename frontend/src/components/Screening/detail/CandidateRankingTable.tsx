import React from 'react';
import { ChevronLeft, ChevronRight, Loader2, Search, SquareKanban, UploadCloud, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ScreeningDecision, ScreeningItemResponse, ScreeningResponse } from '../../../types';
import { useLanguageStore } from '../../../store';
import { avatarSrc } from '../../../utils';
import {
  Avatar,
  Badge,
  Button,
  Card,
  cn,
  EmptyState,
  IconButton,
  Input,
  Select,
  Skeleton,
  TabPanel,
  Table,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type BadgeTone,
} from '../../../ui';

export type RankingSortOption = 'score_desc' | 'score_asc' | 'name_asc';

export interface CandidateRankingTableProps {
  screening: ScreeningResponse | null;
  displayedItems: ScreeningItemResponse[];
  loadingItems: boolean;
  totalElements: number;
  totalPages: number;
  page: number;
  pageSize: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  decisionFilter: ScreeningDecision | 'ALL';
  setDecisionFilter: React.Dispatch<React.SetStateAction<ScreeningDecision | 'ALL'>>;
  sortOption: RankingSortOption;
  setSortOption: React.Dispatch<React.SetStateAction<RankingSortOption>>;
  minScoreFilter: number | undefined;
  setMinScoreFilter: React.Dispatch<React.SetStateAction<number | undefined>>;
  setShowUploadZone: React.Dispatch<React.SetStateAction<boolean>>;
  openCandidateDrawer: (candidate: ScreeningItemResponse, defaultTab?: 'match' | 'cv') => void;
  handleUpdateDecision: (candidateId: number, newDecision: ScreeningDecision) => void;
  /** N4: id các ứng viên đang chọn để so sánh (tối đa {@link MAX_COMPARE}) */
  compareIds: number[];
  toggleCompare: (candidateId: number) => void;
  /** N18: đưa một ứng viên đã Shortlist sang bảng Tuyển dụng */
  onMoveToPipeline: (candidate: ScreeningItemResponse) => void;
  movingToPipelineId: number | null;
}

/** N4: số ứng viên so sánh cùng lúc (khớp giới hạn của backend). */
export const MAX_COMPARE = 3;

type DecisionTab = ScreeningDecision | 'ALL';

const scoreTone = (score: number): BadgeTone => (score >= 80 ? 'success' : score >= 60 ? 'warning' : 'danger');

/**
 * Thanh lọc (quyết định, tìm kiếm, sắp xếp, điểm tối thiểu), bảng xếp hạng và phân trang (G47, U6i).
 * Bấm hàng mở ngăn kéo ứng viên; nút trong hàng dùng được bằng bàn phím.
 */
const CandidateRankingTableBase: React.FC<CandidateRankingTableProps> = ({
  screening,
  displayedItems,
  loadingItems,
  totalElements,
  totalPages,
  page,
  pageSize,
  setPage,
  searchQuery,
  setSearchQuery,
  decisionFilter,
  setDecisionFilter,
  sortOption,
  setSortOption,
  minScoreFilter,
  setMinScoreFilter,
  setShowUploadZone,
  openCandidateDrawer,
  handleUpdateDecision,
  compareIds,
  toggleCompare,
  onMoveToPipeline,
  movingToPipelineId,
}) => {
  const { t } = useLanguageStore();
  const blind = screening?.blindMode ?? false;
  const compareFull = compareIds.length >= MAX_COMPARE;

  const nameOf = (c: ScreeningItemResponse) =>
    c.blinded ? t.blindMode.candidateAlias.replace('{id}', String(c.id)) : c.candidateName || t.screening.unnamedCandidate;

  return (
    <Card id="candidate-ranking-table" className="flex flex-col">
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <Tabs<DecisionTab>
          items={[
            { id: 'ALL', label: t.screening.allApplicants, count: screening?.totalResumes ?? totalElements },
            { id: 'SHORTLISTED', label: t.screening.shortlisted, count: screening?.shortlistedCount ?? 0 },
            { id: 'REJECTED', label: t.screening.rejected, count: screening?.rejectedCount ?? 0 },
            { id: 'PENDING', label: t.screening.pendingReview, count: screening?.pendingCount ?? 0 },
          ]}
          value={decisionFilter}
          onChange={(id) => {
            setDecisionFilter(id);
            setPage(1);
          }}
          ariaLabel={t.screeningTable.decisionFilter}
          idPrefix="ranking-decision"
        />
        {/* Canh mép trên: dòng gợi ý dưới ô tìm kiếm không đẩy hai ô chọn bên cạnh lệch xuống */}
        <div role="search" aria-label={t.screeningTable.filters} className="flex flex-col gap-3 md:flex-row md:items-start">
          <Input
            label={t.matchHistoryPage.searchLabel}
            containerClassName="flex-1"
            leftIcon={<Search className="size-4" aria-hidden="true" />}
            placeholder={t.screening.searchPlaceholder}
            hint={t.screeningTable.searchHint}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Select
            label={t.screeningTable.sort}
            containerClassName="md:w-52"
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value as RankingSortOption);
              setPage(1);
            }}
            options={[
              { value: 'score_desc', label: t.screeningDetail.scoreDesc },
              { value: 'score_asc', label: t.screeningDetail.scoreAsc },
              // N11: thứ tự theo tên cũng làm lộ tên, nên tắt khi ẩn danh (backend cũng bỏ qua sort này)
              { value: 'name_asc', label: blind ? t.blindMode.nameSortDisabled : t.screeningDetail.candidateName, disabled: blind },
            ]}
          />
          <Select
            label={t.screeningTable.minScore}
            containerClassName="md:w-48"
            value={minScoreFilter !== undefined ? String(minScoreFilter) : ''}
            onChange={(e) => {
              setMinScoreFilter(e.target.value ? parseInt(e.target.value, 10) : undefined);
              setPage(1);
            }}
            options={[
              { value: '', label: t.screeningDetail.allScores },
              { value: '80', label: t.screeningDetail.highScore },
              { value: '60', label: t.screeningDetail.fairScore },
              { value: '40', label: t.screeningDetail.lowScore },
            ]}
          />
        </div>
      </div>

      <TabPanel tab={decisionFilter} idPrefix="ranking-decision">
        {loadingItems ? (
          <div className="flex flex-col gap-2 p-4" role="status" aria-label={t.common.loading}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Users className="size-6" />}
              title={t.screening.noCandidatesFound}
              description={t.screening.noCandidatesFoundDesc}
              action={
                <Button leftIcon={<UploadCloud className="size-4" aria-hidden="true" />} onClick={() => setShowUploadZone(true)}>
                  {t.screening.uploadBatch}
                </Button>
              }
            />
          </div>
        ) : (
          <Table containerClassName="rounded-none border-0" className="min-w-[760px]">
            <caption className="sr-only">{t.screeningTable.caption}</caption>
            <THead>
              <tr>
                <TH className="w-12 text-center">
                  <span className="sr-only">{t.candidateCompare.selectColumn}</span>
                </TH>
                <TH className="w-14 text-center">{t.screening.rank}</TH>
                <TH>{t.screening.candidate}</TH>
                <TH className="text-center">{t.screening.matchScore}</TH>
                <TH>{t.screening.matchedSkills}</TH>
                <TH className="text-center">{t.screening.decision}</TH>
                <TH className="text-right">{t.common.actions}</TH>
              </tr>
            </THead>
            <TBody>
              {displayedItems.map((c, idx) => {
                const rank = (page - 1) * pageSize + idx + 1;
                const name = nameOf(c);
                const skills = c.matchedSkills ?? [];
                const checked = compareIds.includes(c.id);
                return (
                  <TR key={c.id} className="cursor-pointer" selected={checked} onClick={() => openCandidateDrawer(c, 'cv')}>
                    <TD className="text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="size-4 cursor-pointer accent-brand-700 disabled:cursor-not-allowed"
                        checked={checked}
                        disabled={!checked && compareFull}
                        title={!checked && compareFull ? t.candidateCompare.limitHint : undefined}
                        aria-label={t.candidateCompare.selectLabel.replace('{name}', name)}
                        onChange={() => toggleCompare(c.id)}
                      />
                    </TD>
                    <TD className="text-center">
                      <span
                        className={cn(
                          'inline-flex size-7 items-center justify-center rounded-full text-xs font-bold tabular-nums',
                          rank <= 3 ? 'bg-brand-200 text-brand-900' : 'text-muted',
                        )}
                      >
                        {rank}
                      </span>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar name={c.blinded ? undefined : c.candidateName} src={avatarSrc(c.candidateAvatarUrl)} size="sm" />
                        <div className="min-w-0">
                          <div className="max-w-56 truncate font-bold text-ink">{name}</div>
                          <div className="max-w-56 truncate text-xs text-muted">
                            {c.blinded ? t.blindMode.hiddenInfo : c.candidateEmail || c.originalFilename}
                          </div>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-center">
                      {c.score != null ? (
                        <Badge tone={scoreTone(c.score)} className="tabular-nums">
                          {c.score} / 100
                        </Badge>
                      ) : c.resumeStatus === 'FAILED' ? (
                        <Badge tone="danger">{t.batchStatus.failed}</Badge>
                      ) : (
                        <Badge tone="info">
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          {t.common.loading}
                        </Badge>
                      )}
                    </TD>
                    <TD>
                      {skills.length > 0 ? (
                        <ul className="flex flex-wrap items-center gap-1">
                          {skills.slice(0, 3).map((s) => (
                            <li key={s}>
                              <Badge tone="neutral">{s}</Badge>
                            </li>
                          ))}
                          {skills.length > 3 && <li className="text-xs text-muted">+{skills.length - 3}</li>}
                        </ul>
                      ) : (
                        <span className="text-xs text-muted">{c.score != null ? t.common.none : '–'}</span>
                      )}
                    </TD>
                    <TD className="text-center" onClick={(e) => e.stopPropagation()}>
                      {/* N33: đã vào bảng Tuyển dụng thì quyết định ở bảng, không đổi ở đây */}
                      {c.pipelineStatus ? (
                        <span className="text-xs font-semibold text-muted">{t.screeningNextStep.decidedOnBoard}</span>
                      ) : (
                      <div role="group" aria-label={`${t.screening.decision}: ${name}`} className="inline-flex gap-1 rounded-control bg-brand-100 p-0.5">
                        <button
                          type="button"
                          aria-pressed={c.decision === 'SHORTLISTED'}
                          onClick={() => handleUpdateDecision(c.id, 'SHORTLISTED')}
                          className={cn(
                            'h-7 cursor-pointer rounded-chip px-2.5 text-xs font-bold transition-colors',
                            c.decision === 'SHORTLISTED' ? 'bg-brand-700 text-white' : 'text-ink-soft hover:bg-surface',
                          )}
                        >
                          {t.screening.shortlistBtn}
                        </button>
                        <button
                          type="button"
                          aria-pressed={c.decision === 'REJECTED'}
                          onClick={() => handleUpdateDecision(c.id, 'REJECTED')}
                          className={cn(
                            'h-7 cursor-pointer rounded-chip px-2.5 text-xs font-bold transition-colors',
                            c.decision === 'REJECTED' ? 'bg-danger-600 text-white' : 'text-ink-soft hover:bg-surface',
                          )}
                        >
                          {t.screening.rejectBtn}
                        </button>
                      </div>
                      )}
                    </TD>
                    <TD className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex flex-col items-end gap-1.5">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="secondary" size="sm" onClick={() => openCandidateDrawer(c, 'cv')}>
                            {t.screening.viewCv}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openCandidateDrawer(c, 'match')}>
                            {t.screening.aiScore}
                          </Button>
                        </div>
                        {/* N18 (G109): người đã Shortlist đưa sang bảng Tuyển dụng; đã có thì hiện bước hiện tại */}
                        {c.pipelineStatus ? (
                          <Link
                            to={`/pipeline?jd=${screening?.jdId ?? ''}`}
                            className="text-xs font-semibold text-brand-800 underline-offset-2 hover:underline"
                          >
                            {t.applicationPipeline.inPipeline.replace('{stage}', t.pipelinePage.stages[c.pipelineStatus])}
                          </Link>
                        ) : (
                          c.decision === 'SHORTLISTED' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              leftIcon={<SquareKanban className="size-3.5" aria-hidden="true" />}
                              loading={movingToPipelineId === c.id}
                              aria-label={t.applicationPipeline.moveLabel.replace('{name}', name)}
                              onClick={() => onMoveToPipeline(c)}
                            >
                              {t.applicationPipeline.moveToPipeline}
                            </Button>
                          )
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </TabPanel>

      {totalPages > 1 && (
        <nav aria-label={t.screeningTable.pagination} className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-muted">
          <span>
            {t.screening.showing} {displayedItems.length} {t.screening.of} {totalElements} {t.screening.applicants}
          </span>
          <div className="flex items-center gap-2">
            <IconButton
              variant="secondary"
              size="sm"
              label={t.screeningTable.prevPage}
              icon={<ChevronLeft className="size-4" aria-hidden="true" />}
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
            />
            <span className="font-semibold text-ink tabular-nums" aria-current="page">
              {t.screening.page} {page} {t.screening.of} {totalPages}
            </span>
            <IconButton
              variant="secondary"
              size="sm"
              label={t.screeningTable.nextPage}
              icon={<ChevronRight className="size-4" aria-hidden="true" />}
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            />
          </div>
        </nav>
      )}
    </Card>
  );
};

/** React.memo (G48): không render lại khi state không liên quan của trang đổi (ví dụ gõ ghi chú trong drawer). */
export const CandidateRankingTable = React.memo(CandidateRankingTableBase);

export default CandidateRankingTable;
