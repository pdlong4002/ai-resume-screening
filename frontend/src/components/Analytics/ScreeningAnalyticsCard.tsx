import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { ScreeningStatsResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Card, CardBody, CardHeader, TabPanel, Tabs } from '../../ui';

export interface ScreeningAnalyticsCardProps {
  /** N15: thống kê cả phiên; null khi đang tải / lỗi */
  stats: ScreeningStatsResponse | null;
}

type View = 'brackets' | 'components' | 'decisions';
type Point = { label: string; value: number };

/** Màu từ token (index.css @theme); recharts nhận màu qua thuộc tính nên dùng biến CSS. Một chuỗi số liệu → một màu. */
const CHART = {
  bar: 'var(--color-brand-600)',
  grid: 'var(--color-line)',
  axis: 'var(--color-muted)',
  ink: 'var(--color-ink)',
  surface: 'var(--color-surface)',
};

/**
 * Thống kê phiên lọc hồ sơ (U6i, N15): phân bố điểm, điểm trung bình theo thành phần, quyết định,
 * tính trên cả phiên (API thống kê), không chỉ trang đang xem.
 * Dạng cột vì các nhóm là rời rạc; có bảng ẩn cho trình đọc màn hình.
 */
export const ScreeningAnalyticsCard: React.FC<ScreeningAnalyticsCardProps> = ({ stats }) => {
  const { t } = useLanguageStore();
  const [view, setView] = useState<View>('brackets');

  const data = useMemo<Point[]>(() => {
    if (!stats) return [];
    if (view === 'brackets') {
      return stats.scoreBrackets.map((b) => ({ label: b.label.replace('-', '–'), value: b.count }));
    }
    if (view === 'components') {
      return [
        { label: t.scoreBreakdown.technicalSkills, value: stats.avgSkill ?? 0 },
        { label: t.scoreBreakdown.semanticRelevance, value: stats.avgSemantic ?? 0 },
        { label: t.scoreBreakdown.experienceHistory, value: stats.avgExperience ?? 0 },
        { label: t.scoreBreakdown.educationLevel, value: stats.avgEducation ?? 0 },
      ];
    }
    return [
      { label: t.screening.shortlisted, value: stats.shortlisted },
      { label: t.screening.pendingReview, value: stats.pending },
      { label: t.screening.rejected, value: stats.rejected },
    ];
  }, [view, stats, t]);

  const valueLabel = view === 'components' ? t.screeningAnalytics.avgScore : t.screeningAnalytics.candidates;
  const views: { id: View; label: string }[] = [
    { id: 'brackets', label: t.screeningAnalytics.viewBrackets },
    { id: 'components', label: t.screeningAnalytics.viewComponents },
    { id: 'decisions', label: t.screeningAnalytics.viewDecisions },
  ];
  const title = views.find((v) => v.id === view)?.label ?? '';

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <BarChart3 className="size-4 text-brand-700" aria-hidden="true" />
            {t.screeningAnalytics.title}
          </span>
        }
        description={stats ? t.screeningAnalytics.scope.replace('{scored}', String(stats.scoredCount)).replace('{total}', String(stats.totalItems)) : undefined}
        actions={<Tabs items={views} value={view} onChange={setView} ariaLabel={t.screeningAnalytics.title} idPrefix="screening-analytics" />}
      />
      <CardBody>
        <TabPanel tab={view} idPrefix="screening-analytics">
          {!stats || stats.totalItems === 0 ? (
            <p className="flex h-56 items-center justify-center text-sm text-muted">{t.analytics.noData}</p>
          ) : (
            <>
              <div className="h-60 w-full" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke={CHART.grid} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART.axis }} axisLine={{ stroke: CHART.grid }} tickLine={false} interval={0} />
                    <YAxis
                      allowDecimals={false}
                      domain={view === 'components' ? [0, 100] : [0, 'auto']}
                      tick={{ fontSize: 12, fill: CHART.axis }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--color-brand-50)' }}
                      formatter={(value) => [value, valueLabel]}
                      contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: CHART.grid, color: CHART.ink, background: CHART.surface }}
                    />
                    <Bar dataKey="value" fill={CHART.bar} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                      <LabelList dataKey="value" position="top" style={{ fontSize: 12, fill: CHART.ink, fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Bảng thay cho biểu đồ với trình đọc màn hình */}
              <table className="sr-only">
                <caption>{title}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.screeningAnalytics.group}</th>
                    <th scope="col">{valueLabel}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((p) => (
                    <tr key={p.label}>
                      <td>{p.label}</td>
                      <td>{p.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </TabPanel>
      </CardBody>
    </Card>
  );
};

export default ScreeningAnalyticsCard;
