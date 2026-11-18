import React, { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { ScreeningItemResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Card, CardBody, CardHeader, TabPanel, Tabs } from '../../ui';

export interface ScreeningAnalyticsCardProps {
  items: ScreeningItemResponse[];
  scoreStats: { avg: number; max: number; min: number };
  shortlistedCount?: number;
  totalApplicants?: number;
  onViewMore?: () => void;
}

type View = 'brackets' | 'components' | 'decisions';
type Point = { label: string; value: number; hint?: string };

/** Màu từ token (index.css @theme); recharts nhận màu qua thuộc tính nên dùng biến CSS. Một chuỗi số liệu → một màu. */
const CHART = {
  bar: 'var(--color-brand-600)',
  grid: 'var(--color-line)',
  axis: 'var(--color-muted)',
  ink: 'var(--color-ink)',
  surface: 'var(--color-surface)',
};

/**
 * Thống kê phiên lọc hồ sơ (U6i): phân bố điểm, điểm trung bình theo thành phần, quyết định.
 * Dữ liệu là các ứng viên đang hiển thị (trang hiện tại), ghi rõ ngay dưới tiêu đề.
 * Dạng đường mềm có vùng tô (theo yêu cầu 2026-11-18), màu từ token; có bảng ẩn cho trình đọc màn hình.
 */
export const ScreeningAnalyticsCard: React.FC<ScreeningAnalyticsCardProps> = ({ items = [] }) => {
  const { t } = useLanguageStore();
  const [view, setView] = useState<View>('brackets');
  const scored = useMemo(() => items.filter((i) => i.score != null), [items]);

  const data = useMemo<Point[]>(() => {
    if (view === 'brackets') {
      const ranges: [string, number, number][] = [
        ['<50', 0, 50],
        ['50–69', 50, 70],
        ['70–79', 70, 80],
        ['80–89', 80, 90],
        ['90+', 90, 101],
      ];
      return ranges.map(([label, min, max]) => ({
        label,
        value: scored.filter((i) => (i.score as number) >= min && (i.score as number) < max).length,
      }));
    }
    if (view === 'components') {
      // Trung bình chỉ tính trên các CV có thành phần đó; null = "không áp dụng", không tính như 0 điểm
      const avg = (key: 'skill' | 'semantic' | 'experience' | 'education') => {
        const values = items
          .map((i) => i.breakdown?.scoreBreakdown?.[key])
          .filter((v): v is number => v != null);
        return values.length ? Math.round(values.reduce((a, v) => a + v, 0) / values.length) : 0;
      };
      return [
        { label: t.scoreBreakdown.technicalSkills, value: avg('skill') },
        { label: t.scoreBreakdown.semanticRelevance, value: avg('semantic') },
        { label: t.scoreBreakdown.experienceHistory, value: avg('experience') },
        { label: t.scoreBreakdown.educationLevel, value: avg('education') },
      ];
    }
    return [
      { label: t.screening.shortlisted, value: items.filter((i) => i.decision === 'SHORTLISTED').length },
      { label: t.screening.pendingReview, value: items.filter((i) => !i.decision || i.decision === 'PENDING').length },
      { label: t.screening.rejected, value: items.filter((i) => i.decision === 'REJECTED').length },
    ];
  }, [view, items, scored, t]);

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
        description={t.screeningAnalytics.scope.replace('{n}', String(items.length))}
        actions={<Tabs items={views} value={view} onChange={setView} ariaLabel={t.screeningAnalytics.title} idPrefix="screening-analytics" />}
      />
      <CardBody>
        <TabPanel tab={view} idPrefix="screening-analytics">
          {items.length === 0 ? (
            <p className="flex h-56 items-center justify-center text-sm text-muted">{t.analytics.noData}</p>
          ) : (
            <>
              <div className="h-60 w-full" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ top: 24, right: 24, left: -20, bottom: 0 }}>
                    <defs>
                      {/* Vùng tô nhạt dần dưới đường, cùng màu token */}
                      <linearGradient id="screeningAnalyticsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.bar} stopOpacity={0.25} />
                        <stop offset="100%" stopColor={CHART.bar} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={CHART.grid} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: CHART.axis }}
                      axisLine={{ stroke: CHART.grid }}
                      tickLine={false}
                      interval={0}
                      padding={{ left: 16, right: 16 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      domain={view === 'components' ? [0, 100] : [0, 'auto']}
                      tick={{ fontSize: 12, fill: CHART.axis }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ stroke: CHART.bar, strokeWidth: 1, strokeDasharray: '4 4' }}
                      formatter={(value) => [value, valueLabel]}
                      contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: CHART.grid, color: CHART.ink, background: CHART.surface }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={CHART.bar}
                      strokeWidth={2}
                      fill="url(#screeningAnalyticsFill)"
                      dot={{ r: 4, fill: CHART.surface, stroke: CHART.bar, strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: CHART.surface, stroke: CHART.bar, strokeWidth: 2 }}
                      isAnimationActive={false}
                    >
                      <LabelList dataKey="value" position="top" offset={10} style={{ fontSize: 12, fill: CHART.ink, fontWeight: 600 }} />
                    </Area>
                  </AreaChart>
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
