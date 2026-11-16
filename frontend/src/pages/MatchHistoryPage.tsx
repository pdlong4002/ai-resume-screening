import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  History,
  Sparkles,
  Search,
  ArrowRight,
  Briefcase,
  FileText,
  Calendar,
  CheckCircle2,
  XCircle,
  Filter,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { matchingService } from '../services';
import type { MatchResponse } from '../types';
import { EmptyState, CardSkeleton, ConfirmModal, LoadMoreButton } from '../common';
import { useLanguageStore } from '../store';

/** Số kết quả mỗi lần tải (backend giới hạn tối đa 100). */
const HISTORY_PAGE_SIZE = 50;

export const MatchHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguageStore();

  const [matches, setMatches] = useState<MatchResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // G35: lịch sử match phân trang ở backend
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [matchToDelete, setMatchToDelete] = useState<MatchResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState<'ALL' | 'HIGH' | 'MODERATE' | 'LOW'>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'SCORE_DESC' | 'SCORE_ASC'>('NEWEST');

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setIsLoading(true);
        const data = await matchingService.getMyMatches(1, HISTORY_PAGE_SIZE);
        setMatches(data.items);
        setHistoryPage(1);
        setHistoryTotal(data.totalElements);
      } catch (err: any) {
        toast.error(err.message || 'Failed to load match history');
      } finally {
        setIsLoading(false);
      }
    };

    fetchMatches();
  }, []);

  const handleLoadMore = async () => {
    try {
      setLoadingMore(true);
      const data = await matchingService.getMyMatches(historyPage + 1, HISTORY_PAGE_SIZE);
      setMatches((prev) => [...prev, ...data.items]);
      setHistoryPage(historyPage + 1);
      setHistoryTotal(data.totalElements);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load match history');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleDeleteMatch = async () => {
    if (!matchToDelete) return;
    try {
      setIsDeleting(true);
      await matchingService.deleteMatch(matchToDelete.id);
      setMatches((prev) => prev.filter((item) => item.id !== matchToDelete.id));
      setHistoryTotal((total) => Math.max(0, total - 1));
      toast.success(t.matchHistory.deleteSuccess);
      setMatchToDelete(null);
    } catch (err: any) {
      toast.error(err.message || t.matchHistory.deleteFailed);
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered and Sorted list
  const filteredMatches = matches
    .filter((m) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = m.jdTitle?.toLowerCase().includes(q);
        const matchesResume = m.resumeFilename?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesResume) return false;
      }

      // 2. Score filter
      if (scoreFilter === 'HIGH' && m.score < 75) return false;
      if (scoreFilter === 'MODERATE' && (m.score < 50 || m.score >= 75)) return false;
      if (scoreFilter === 'LOW' && m.score >= 50) return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'SCORE_DESC') return b.score - a.score;
      if (sortBy === 'SCORE_ASC') return a.score - b.score;
      // Default: NEWEST
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>{t.matchHistory.title}</span>
            <History className="w-5 h-5 text-[#184e36]" />
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.matchHistory.subtitle}
          </p>
        </div>

        <button
          onClick={() => navigate('/new-match')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#184e36] hover:bg-[#123e2b] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{t.resumes.newMatch}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t.matchHistory.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs text-slate-800 bg-white transition-all outline-hidden"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-2">
          {/* Score Range */}
          <div className="relative">
            <select
              value={scoreFilter}
              onChange={(e) => setScoreFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white hover:border-slate-300 transition-all outline-hidden cursor-pointer"
            >
              <option value="ALL">{t.matchHistory.allScores}</option>
              <option value="HIGH">{t.matchHistory.highFit}</option>
              <option value="MODERATE">{t.matchHistory.moderateFit}</option>
              <option value="LOW">{t.matchHistory.lowFit}</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white hover:border-slate-300 transition-all outline-hidden cursor-pointer"
            >
              <option value="NEWEST">{t.matchHistory.newestFirst}</option>
              <option value="SCORE_DESC">{t.matchHistory.highestScore}</option>
              <option value="SCORE_ASC">{t.matchHistory.lowestScore}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      )}

      {/* Matches List */}
      {!isLoading && filteredMatches.length > 0 && (
        <div className="space-y-3.5">
          {filteredMatches.map((m) => {
            const score = m.score;
            let badgeColors = 'bg-emerald-50 text-emerald-700 border-emerald-200';
            if (score < 50) {
              badgeColors = 'bg-rose-50 text-rose-700 border-rose-200';
            } else if (score < 75) {
              badgeColors = 'bg-amber-50 text-amber-700 border-amber-200';
            }

            return (
              <div
                key={m.id}
                className="bg-white rounded-3xl border border-slate-200/80 hover:border-emerald-300 p-5 shadow-xs hover:shadow-[0_10px_30px_rgba(30,80,45,0.06)] transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Left: Info */}
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-xl bg-emerald-50 text-emerald-800">
                      <Briefcase className="w-4 h-4" />
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {m.jdTitle}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>{m.resumeFilename}</span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                    </span>
                  </div>

                  {/* Skills quick counts */}
                  <div className="flex items-center gap-3 pt-1 text-xs">
                    <span className="flex items-center gap-1 text-emerald-700 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{m.matchedSkills?.length ?? 0} {t.matchHistory.matched}</span>
                    </span>
                    <span className="flex items-center gap-1 text-rose-600 font-medium">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{m.missingSkills?.length ?? 0} {t.matchHistory.missing}</span>
                    </span>
                  </div>
                </div>

                {/* Right: Score & View Details */}
                <div className="flex items-center justify-between md:justify-end gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                  {/* Score pill */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`px-3 py-1.5 rounded-xl border text-center font-bold text-sm ${badgeColors}`}
                    >
                      <span className="text-base font-extrabold">{score}</span>
                      <span className="text-[10px] opacity-70"> / 100</span>
                    </div>
                  </div>

                  {/* CTA & Actions */}
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/matches/${m.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-[#2e7d52] text-emerald-800 hover:text-white font-bold text-xs rounded-2xl transition-all"
                    >
                      <span>{t.matchHistory.viewAnalysis}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      onClick={() => setMatchToDelete(m)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && matches.length > 0 && (
        <LoadMoreButton
          shown={matches.length}
          total={historyTotal}
          loading={loadingMore}
          onClick={handleLoadMore}
        />
      )}

      {/* Empty Filter Result */}
      {!isLoading && matches.length > 0 && filteredMatches.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-3">
          <Filter className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-xs font-bold text-slate-800">{t.matchHistory.noMatchingEvaluations}</h3>
          <p className="text-[11px] text-slate-500">
            {t.matchHistory.noMatchingDesc}
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setScoreFilter('ALL');
            }}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
          >
            {t.matchHistory.clearFilters}
          </button>
        </div>
      )}

      {/* Empty State (No matches ever) */}
      {!isLoading && matches.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
          <EmptyState
            icon={<History className="w-8 h-8 text-[#184e36]" />}
            title={t.matchHistory.noMatchesYet}
            description={t.matchHistory.noMatchesYetDesc}
            actionText={t.matchHistory.launchFirstMatch}
            onAction={() => navigate('/new-match')}
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!matchToDelete}
        title={t.matchHistory.deleteMatchTitle}
        message={`${t.matchHistory.deleteMatchMessage} (${matchToDelete?.jdTitle || ''})`}
        confirmText={t.matchHistory.deleteMatchConfirm}
        cancelText={t.common.cancel}
        isDanger={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteMatch}
        onCancel={() => setMatchToDelete(null)}
      />
    </div>
  );
};

export default MatchHistoryPage;
