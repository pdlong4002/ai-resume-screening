import React, { useMemo } from 'react';
import { History, Loader2, TrendingDown, TrendingUp } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { matchingService } from '../../services';
import { useLanguageStore } from '../../store';
import { Badge, Card, CardBody, CardHeader } from '../../ui';

/** Màu biểu đồ lấy từ token (index.css @theme); recharts nhận màu qua thuộc tính nên dùng biến CSS. */
const CHART = {
  line: 'var(--color-brand-600)',
  grid: 'var(--color-line)',
  axis: 'var(--color-muted)',
  ink: 'var(--color-ink)',
  surface: 'var(--color-surface)',
};

export interface ScoreHistoryCardProps {
  /** CV của match đang xem; lịch sử lấy theo cả chuỗi phiên bản chứa CV này */
  resumeId: number;
  /** Chỉ vẽ điểm của JD này */
  jdId: number;
}

interface ChartPoint {
  label: string;
  version: number;
  score: number;
  filename: string;
  isCurrent: boolean;
}

/** N10b (G28): điểm của cùng một JD qua từng phiên bản CV (v1 → v2 → ...). */
export const ScoreHistoryCard: React.FC<ScoreHistoryCardProps> = ({ resumeId, jdId }) => {
  const { t } = useLanguageStore();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['scoreHistory', resumeId],
    queryFn: () => matchingService.getScoreHistory(resumeId),
    staleTime: 30_000,
  });

  const points: ChartPoint[] = useMemo(() => {
    const series = data?.series.find((s) => s.jdId === jdId);
    if (!series) return [];
    const fileOf = new Map(data?.versions.map((v) => [v.version, v.originalFilename]) ?? []);
    return series.points.map((p) => ({
      label: t.scoreHistory.versionLabel.replace('{n}', String(p.version)),
      version: p.version,
      score: p.score,
      filename: fileOf.get(p.version) ?? '',
      isCurrent: p.resumeId === resumeId,
    }));
  }, [data, jdId, resumeId, t.scoreHistory.versionLabel]);

  if (isLoading) {
    return (
      <Card>
        <CardBody role="status" className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {t.scoreHistory.loading}
        </CardBody>
      </Card>
    );
  }

  // Lỗi tải lịch sử không được làm hỏng trang kết quả: chỉ báo ngắn gọn
  if (isError) {
    return (
      <Card>
        <CardBody className="text-sm text-muted">{t.scoreHistory.failed}</CardBody>
      </Card>
    );
  }

  if (points.length === 0) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const delta = last.score - first.score;
  const summary = t.scoreHistory.change
    .replace('{from}', `${first.label}: ${first.score}`)
    .replace('{to}', `${last.label}: ${last.score}`);

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <History className="size-4 text-brand-700" aria-hidden="true" />
            {t.scoreHistory.title}
          </span>
        }
        description={t.scoreHistory.subtitle}
        actions={
          points.length > 1 && (
            <Badge tone={delta >= 0 ? 'success' : 'danger'}>
              {delta >= 0 ? (
                <TrendingUp className="size-3.5" aria-hidden="true" />
              ) : (
                <TrendingDown className="size-3.5" aria-hidden="true" />
              )}
              {`${summary} (${delta >= 0 ? '+' : ''}${delta})`}
            </Badge>
          )
        }
      />
      <CardBody>
        {points.length === 1 ? (
          <p className="rounded-control bg-surface-muted px-3 py-2.5 text-sm text-muted">{t.scoreHistory.single}</p>
        ) : (
          <>
            <div className="h-48 w-full" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke={CHART.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: CHART.axis }}
                    axisLine={{ stroke: CHART.grid }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    domain={[0, 100]}
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: CHART.axis }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ stroke: CHART.grid, strokeWidth: 1 }}
                    formatter={(value) => [value, t.scoreHistory.scoreTooltip]}
                    labelFormatter={(label, payload) => {
                      const p = payload?.[0]?.payload as ChartPoint | undefined;
                      if (!p) return label;
                      return `${label} · ${p.filename}${p.isCurrent ? ` (${t.scoreHistory.current})` : ''}`;
                    }}
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      borderColor: CHART.grid,
                      color: CHART.ink,
                      background: CHART.surface,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={CHART.line}
                    strokeWidth={2}
                    dot={{ r: 4, fill: CHART.surface, stroke: CHART.line, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: CHART.surface, stroke: CHART.line, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {/* Bảng thay cho biểu đồ với trình đọc màn hình */}
            <table className="sr-only">
              <caption>{t.scoreHistory.title}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.scoreHistory.versionColumn}</th>
                  <th scope="col">{t.scoreHistory.scoreTooltip}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.version}>
                    <td>{`${p.label} · ${p.filename}${p.isCurrent ? ` (${t.scoreHistory.current})` : ''}`}</td>
                    <td>{p.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </CardBody>
    </Card>
  );
};

export default ScoreHistoryCard;
