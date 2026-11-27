import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { pipelineService } from '../../services';
import { useLanguageStore } from '../../store';
import { Card, CardBody, CardHeader, Skeleton } from '../../ui';

/** Màu từ token (index.css @theme). Mỗi biểu đồ một chuỗi số liệu → một màu, không cần chú giải. */
const CHART = {
  bar: 'var(--color-brand-600)',
  grid: 'var(--color-line)',
  axis: 'var(--color-muted)',
  ink: 'var(--color-ink)',
  surface: 'var(--color-surface)',
};

interface Point {
  label: string;
  value: number;
}

/** Cột một chuỗi + tooltip khi rê chuột + bảng ẩn cho trình đọc màn hình. */
const SingleSeriesBars: React.FC<{ title: string; valueLabel: string; groupLabel: string; data: Point[] }> = ({
  title,
  valueLabel,
  groupLabel,
  data,
}) => (
  <section className="flex flex-col gap-2">
    <h3 className="text-sm font-bold text-ink">{title}</h3>
    <div className="h-56 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: CHART.axis }} axisLine={{ stroke: CHART.grid }} tickLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART.axis }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'var(--color-brand-50)' }}
            formatter={(value) => [value, valueLabel]}
            contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: CHART.grid, color: CHART.ink, background: CHART.surface }}
          />
          <Bar dataKey="value" fill={CHART.bar} maxBarSize={28} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="value" position="top" style={{ fontSize: 12, fill: CHART.ink, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
    <table className="sr-only">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">{groupLabel}</th>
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
  </section>
);

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex flex-col rounded-control border border-line px-3 py-2">
    <span className="text-xs text-muted">{label}</span>
    <span className="text-lg font-bold tabular-nums text-ink">{value}</span>
  </div>
);

/** N24 (G127): báo cáo tuyển dụng của một tin, mở từ trang Tuyển dụng. Không dùng AI. */
export const RecruitmentReportCard: React.FC<{ jdId: number }> = ({ jdId }) => {
  const { t } = useLanguageStore();
  const tr = t.recruitmentReport;
  const tp = t.pipelinePage;
  const query = useQuery({ queryKey: ['pipeline', 'report', jdId], queryFn: () => pipelineService.getReport(jdId) });
  const r = query.data;

  const pairs = (m: Record<string, number>, names: Record<string, string>) =>
    Object.entries(m).map(([k, v]) => `${names[k] ?? k}: ${v}`).join(' · ') || tr.none;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <BarChart3 className="size-4 text-brand-700" aria-hidden="true" />
            {tr.title}
          </span>
        }
        description={tr.description}
      />
      <CardBody className="flex flex-col gap-5">
        {query.isPending && (
          <div role="status" aria-label={tr.loading}>
            <Skeleton className="h-56 w-full" />
          </div>
        )}
        {query.isError && <p className="text-sm text-danger-600">{tr.error}</p>}
        {r && r.totalCandidates === 0 && <p className="text-sm text-muted">{tr.empty}</p>}
        {r && r.totalCandidates > 0 && (
          <>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <Stat label={tr.total} value={r.totalCandidates} />
              <Stat label={tr.rejected} value={r.currentlyRejected} />
              <Stat label={tr.timeToHire} value={r.avgDaysToHire ?? tr.noHireYet} />
              <Stat label={tr.offersTitle} value={r.offers.sent} />
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <SingleSeriesBars
                title={tr.funnelTitle}
                valueLabel={tr.funnelValue}
                groupLabel={tr.stage}
                data={r.funnel.map((s) => ({ label: tp.stages[s.stage], value: s.reached }))}
              />
              <SingleSeriesBars
                title={tr.stayTitle}
                valueLabel={tr.stayValue}
                groupLabel={tr.stage}
                data={r.funnel
                  .filter((s) => r.avgDaysInStage[s.stage] != null)
                  .map((s) => ({ label: tp.stages[s.stage], value: r.avgDaysInStage[s.stage] as number }))}
              />
            </div>
            <dl className="grid gap-2 text-sm md:grid-cols-3">
              <div>
                <dt className="font-bold text-ink">{tr.sourcesTitle}</dt>
                <dd className="text-ink-soft">{pairs(r.bySource, tp.sources)}</dd>
              </div>
              <div>
                <dt className="font-bold text-ink">{tr.reasonsTitle}</dt>
                <dd className="text-ink-soft">{pairs(r.rejectionReasons, tp.reasons)}</dd>
              </div>
              <div>
                <dt className="font-bold text-ink">{tr.offersTitle}</dt>
                <dd className="text-ink-soft">
                  {tr.offersLine
                    .replace('{sent}', String(r.offers.sent))
                    .replace('{accepted}', String(r.offers.accepted))
                    .replace('{declined}', String(r.offers.declined))
                    .replace('{pending}', String(r.offers.pending))
                    .replace('{other}', String(r.offers.withdrawnOrExpired))}
                </dd>
              </div>
            </dl>
          </>
        )}
      </CardBody>
    </Card>
  );
};

export default RecruitmentReportCard;
