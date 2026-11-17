import React from 'react';
import { Users, Loader2, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ScreeningResponse, ScreeningItemResponse, ScreeningDecision } from '../../../types';
import { Skeleton, EmptyState } from '../../../common';
import { useLanguageStore } from '../../../store';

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
}

/** Thanh lọc (decision, tìm kiếm, sắp xếp, điểm tối thiểu), bảng xếp hạng ứng viên và phân trang. Tách từ ScreeningDetailPage (G47). */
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
}) => {
  const { t } = useLanguageStore();

  return (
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
            {/* N11: thứ tự theo tên cũng làm lộ tên, nên tắt khi ẩn danh (backend cũng bỏ qua sort này) */}
            <option value="name_asc" disabled={screening?.blindMode}>
              {screening?.blindMode ? t.blindMode.nameSortDisabled : t.screeningDetail.candidateName}
            </option>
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
                        {candidate.blinded
                          ? t.blindMode.candidateAlias.replace('{id}', String(candidate.id))
                          : candidate.candidateName || t.screening.unnamedCandidate}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                        {candidate.blinded
                          ? t.blindMode.hiddenInfo
                          : candidate.candidateEmail || candidate.originalFilename}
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
  );
};

/** React.memo (G48): không render lại khi state không liên quan của trang đổi (ví dụ gõ ghi chú trong drawer). */
export const CandidateRankingTable = React.memo(CandidateRankingTableBase);

export default CandidateRankingTable;
