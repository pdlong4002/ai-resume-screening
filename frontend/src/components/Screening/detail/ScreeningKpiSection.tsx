import React from 'react';
import { Users, FileCheck2, TrendingUp, Award } from 'lucide-react';
import type { ScreeningResponse, ScreeningItemResponse } from '../../../types';
import { ScreeningAnalyticsCard } from '../../Analytics';
import { useLanguageStore } from '../../../store';

export interface ScreeningKpiSectionProps {
  screening: ScreeningResponse | null;
  items: ScreeningItemResponse[];
  totalElements: number;
  scoreStats: { avg: number; max: number; min: number };
}

/** 4 thẻ KPI và biểu đồ analytics của phiên screening. Tách từ ScreeningDetailPage (G47). */
const ScreeningKpiSectionBase: React.FC<ScreeningKpiSectionProps> = ({
  screening,
  items,
  totalElements,
  scoreStats,
}) => {
  const { t } = useLanguageStore();

  return (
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
  );
};

/** React.memo (G48): không render lại khi state không liên quan của trang đổi (ví dụ gõ ghi chú trong drawer). */
export const ScreeningKpiSection = React.memo(ScreeningKpiSectionBase);

export default ScreeningKpiSection;
