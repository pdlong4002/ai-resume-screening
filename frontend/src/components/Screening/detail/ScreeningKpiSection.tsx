import React from 'react';
import type { ScreeningItemResponse, ScreeningResponse } from '../../../types';
import { ScreeningAnalyticsCard } from '../../Analytics';
import { useLanguageStore } from '../../../store';
import { Card, Skeleton } from '../../../ui';

export interface ScreeningKpiSectionProps {
  screening: ScreeningResponse | null;
  items: ScreeningItemResponse[];
  totalElements: number;
  scoreStats: { avg: number; max: number; min: number };
}

function Kpi({ label, value, hint, loading }: { label: string; value: React.ReactNode; hint?: string; loading: boolean }) {
  return (
    <Card className="flex flex-col gap-1.5 px-5 py-4">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {loading ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <span className="text-3xl font-extrabold tabular-nums text-ink">{value}</span>
      )}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </Card>
  );
}

/** 4 ô số liệu và thẻ thống kê của phiên lọc hồ sơ (G47, U6i). */
const ScreeningKpiSectionBase: React.FC<ScreeningKpiSectionProps> = ({ screening, items, totalElements, scoreStats }) => {
  const { t } = useLanguageStore();
  const loading = screening === null;
  const hasScores = items.some((i) => i.score != null);
  const pageHint = t.screeningAnalytics.scope.replace('{n}', String(items.length));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.screening.totalApplicants} value={screening?.totalResumes || totalElements} loading={loading} />
        <Kpi label={t.screening.shortlisted} value={screening?.shortlistedCount || 0} loading={loading} />
        <Kpi label={t.screening.avgMatchScore} value={hasScores ? scoreStats.avg : '–'} hint={pageHint} loading={loading} />
        <Kpi label={t.screening.topScore} value={hasScores ? scoreStats.max : '–'} hint={pageHint} loading={loading} />
      </div>
      <ScreeningAnalyticsCard items={items} scoreStats={scoreStats} />
    </div>
  );
};

/** React.memo (G48): không render lại khi state không liên quan của trang đổi (ví dụ gõ ghi chú trong drawer). */
export const ScreeningKpiSection = React.memo(ScreeningKpiSectionBase);

export default ScreeningKpiSection;
