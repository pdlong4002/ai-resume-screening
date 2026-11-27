import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, CheckCircle2, FileText, Filter, History, Search, Sparkles, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { matchingService } from '../services';
import type { MatchResponse } from '../types';
import { LoadMoreButton } from '../common';
import { BookmarkletCard, NewMatchDialog } from '../components/Match';
import { clearImportedJd, peekImportedJd } from '../utils';
import { useLanguageStore } from '../store';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Input,
  PageHeader,
  Select,
  Skeleton,
  type BadgeTone,
} from '../ui';

/** Số kết quả mỗi lần tải (backend giới hạn tối đa 100). */
const HISTORY_PAGE_SIZE = 50;
const HISTORY_KEY = ['matches', 'me', 'history'];

type ScoreFilter = 'ALL' | 'HIGH' | 'MODERATE' | 'LOW';
type SortBy = 'NEWEST' | 'SCORE_DESC' | 'SCORE_ASC';

const scoreTone = (score: number): BadgeTone => (score >= 75 ? 'success' : score >= 50 ? 'warning' : 'danger');

/**
 * Kết quả match (U6f): lịch sử match của tôi, lọc/sắp xếp trên các trang đã tải.
 * "So khớp mới" là hộp thoại; `/new-match` cũ chuyển hướng về đây với `?new=1`.
 */
export const MatchHistoryPage: React.FC = () => {
  const { t } = useLanguageStore();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  // N12: JD gửi từ bookmarklet (lấy ra một lần) mở sẵn hộp thoại so khớp
  const [importedJd] = useState(peekImportedJd);
  useEffect(() => clearImportedJd(), []);
  const [newMatch, setNewMatch] = useState(() => ({ open: searchParams.get('new') === '1' || importedJd != null, nonce: 0 }));
  const [matchToDelete, setMatchToDelete] = useState<MatchResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState<ScoreFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortBy>('NEWEST');

  // G35: lịch sử match phân trang ở backend
  const historyQuery = useInfiniteQuery({
    queryKey: HISTORY_KEY,
    queryFn: ({ pageParam }) => matchingService.getMyMatches(pageParam, HISTORY_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.totalElements ? pages.length + 1 : undefined;
    },
  });

  const matches = historyQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const total = historyQuery.data?.pages.at(-1)?.totalElements ?? 0;

  const openNewMatch = () => setNewMatch((m) => ({ open: true, nonce: m.nonce + 1 }));
  const closeNewMatch = () => {
    setNewMatch((m) => ({ ...m, open: false }));
    if (searchParams.has('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleDeleteMatch = async () => {
    if (!matchToDelete) return;
    setIsDeleting(true);
    try {
      await matchingService.deleteMatch(matchToDelete.id);
      setMatchToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ['matches'] });
      toast.success(t.matchHistory.deleteSuccess);
    } catch (err: unknown) {
      // Đóng hộp xác nhận trước để toast lỗi không bị nền tối che
      setMatchToDelete(null);
      toast.error((err as Error).message || t.matchHistory.deleteFailed);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMatches = matches
    .filter((m) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!m.jdTitle?.toLowerCase().includes(q) && !m.resumeFilename?.toLowerCase().includes(q)) return false;
      }
      if (scoreFilter === 'HIGH' && m.score < 75) return false;
      if (scoreFilter === 'MODERATE' && (m.score < 50 || m.score >= 75)) return false;
      if (scoreFilter === 'LOW' && m.score >= 50) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'SCORE_DESC') return b.score - a.score;
      if (sortBy === 'SCORE_ASC') return a.score - b.score;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const clearFilters = () => {
    setSearchQuery('');
    setScoreFilter('ALL');
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader
        title={t.matchHistory.title}
        description={t.matchHistoryPage.lead}
        actions={
          <Button leftIcon={<Sparkles className="size-4" aria-hidden="true" />} onClick={openNewMatch}>
            {t.matchDialog.title}
          </Button>
        }
      />

      {/* N12: bookmarklet (thu gọn), đặt đầu trang cho dễ thấy */}
      <BookmarkletCard />

      <Card role="search" aria-label={t.matchHistoryPage.filtersLabel} className="flex flex-col gap-3 p-4 md:flex-row md:items-end">
        <Input
          label={t.matchHistoryPage.searchLabel}
          containerClassName="flex-1"
          leftIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t.matchHistory.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          label={t.matchHistoryPage.scoreLabel}
          containerClassName="md:w-48"
          value={scoreFilter}
          onChange={(e) => setScoreFilter(e.target.value as ScoreFilter)}
          options={[
            { value: 'ALL', label: t.matchHistory.allScores },
            { value: 'HIGH', label: t.matchHistory.highFit },
            { value: 'MODERATE', label: t.matchHistory.moderateFit },
            { value: 'LOW', label: t.matchHistory.lowFit },
          ]}
        />
        <Select
          label={t.matchHistoryPage.sortLabel}
          containerClassName="md:w-48"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          options={[
            { value: 'NEWEST', label: t.matchHistory.newestFirst },
            { value: 'SCORE_DESC', label: t.matchHistory.highestScore },
            { value: 'SCORE_ASC', label: t.matchHistory.lowestScore },
          ]}
        />
      </Card>

      {historyQuery.isLoading ? (
        <div className="flex flex-col gap-3" role="status" aria-label={t.matchResult.loading}>
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : historyQuery.isError ? (
        <EmptyState
          icon={<History className="size-6" />}
          title={t.matchHistoryPage.loadFailed}
          action={
            <Button variant="secondary" onClick={() => historyQuery.refetch()}>
              {t.matchHistoryPage.retry}
            </Button>
          }
        />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={<History className="size-6" />}
          title={t.matchHistory.noMatchesYet}
          description={t.matchHistory.noMatchesYetDesc}
          action={
            <Button leftIcon={<Sparkles className="size-4" aria-hidden="true" />} onClick={openNewMatch}>
              {t.matchHistory.launchFirstMatch}
            </Button>
          }
        />
      ) : filteredMatches.length === 0 ? (
        <EmptyState
          icon={<Filter className="size-6" />}
          title={t.matchHistory.noMatchingEvaluations}
          description={t.matchHistory.noMatchingDesc}
          action={
            <Button variant="secondary" onClick={clearFilters}>
              {t.matchHistory.clearFilters}
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {filteredMatches.map((m) => (
            <li key={m.id}>
              <Card className="flex flex-col gap-4 p-4 transition-colors hover:border-brand-300 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <h2 className="truncate text-base font-bold text-ink">
                    <Link to={`/matches/${m.id}`} className="hover:underline">
                      {m.jdTitle}
                    </Link>
                  </h2>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <FileText className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{m.resumeFilename}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-4" aria-hidden="true" />
                      <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleDateString()}</time>
                    </span>
                  </p>
                  <p className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      {m.matchedSkills?.length ?? 0} {t.matchHistory.matched}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-danger-700">
                      <XCircle className="size-4" aria-hidden="true" />
                      {m.missingSkills?.length ?? 0} {t.matchHistory.missing}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-line pt-3 md:justify-end md:border-0 md:pt-0">
                  <Badge tone={scoreTone(m.score)} className="px-3 py-1 text-sm">
                    <span className="sr-only">{t.matchHistoryPage.scoreLabelShort}: </span>
                    <span className="tabular-nums">{m.score}</span> / 100
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/matches/${m.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-control px-3 text-sm font-semibold text-brand-700 hover:bg-brand-100"
                    >
                      {t.matchHistory.viewAnalysis}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <IconButton
                      size="sm"
                      label={t.matchHistoryPage.deleteLabel.replace('{title}', m.jdTitle)}
                      icon={<Trash2 className="size-4" aria-hidden="true" />}
                      className="hover:bg-danger-50 hover:text-danger-700"
                      onClick={() => setMatchToDelete(m)}
                    />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {matches.length > 0 && (
        <LoadMoreButton
          shown={matches.length}
          total={total}
          loading={historyQuery.isFetchingNextPage}
          onClick={() => historyQuery.fetchNextPage()}
        />
      )}

      <ConfirmDialog
        open={matchToDelete !== null}
        onClose={() => setMatchToDelete(null)}
        onConfirm={handleDeleteMatch}
        title={t.matchHistory.deleteMatchTitle}
        message={`${t.matchHistory.deleteMatchMessage} (${matchToDelete?.jdTitle ?? ''})`}
        confirmLabel={t.matchHistory.deleteMatchConfirm}
        danger
        loading={isDeleting}
      />

      <NewMatchDialog
        key={newMatch.nonce}
        open={newMatch.open}
        onClose={closeNewMatch}
        initialJd={newMatch.nonce === 0 ? (importedJd ?? undefined) : undefined}
      />

    </div>
  );
};

export default MatchHistoryPage;
