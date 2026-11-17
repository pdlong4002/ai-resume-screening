import React, { useMemo } from 'react';
import { History, Loader2, TrendingDown, TrendingUp } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { matchingService } from '../../services';
import { useLanguageStore } from '../../store';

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
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{t.scoreHistory.loading}</span>
      </div>
    );
  }

  // Lỗi tải lịch sử không được làm hỏng trang kết quả: chỉ báo ngắn gọn
  if (isError) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 text-xs text-slate-500">
        {t.scoreHistory.failed}
      </div>
    );
  }

  if (points.length === 0) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const delta = last.score - first.score;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#174726] flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">{t.scoreHistory.title}</h3>
            <p className="text-xs text-slate-500">{t.scoreHistory.subtitle}</p>
          </div>
        </div>

        {points.length > 1 && (
          <span
            className={`inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded-full text-xs font-bold ${
              delta >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
            }`}
          >
            {delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {t.scoreHistory.change
              .replace('{from}', `${first.label}: ${first.score}`)
              .replace('{to}', `${last.label}: ${last.score}`)}
            {` (${delta >= 0 ? '+' : ''}${delta})`}
          </span>
        )}
      </div>

      {points.length === 1 ? (
        <p className="text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100 p-3">
          {t.scoreHistory.single}
        </p>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                domain={[0, 100]}
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => [value, t.scoreHistory.scoreTooltip]}
                labelFormatter={(label, payload) => {
                  const p = payload?.[0]?.payload as ChartPoint | undefined;
                  if (!p) return label;
                  return `${label} · ${p.filename}${p.isCurrent ? ` (${t.scoreHistory.current})` : ''}`;
                }}
                contentStyle={{ fontSize: 12, borderRadius: 12, borderColor: '#e2e8f0' }}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#16a34a"
                strokeWidth={3}
                dot={{ r: 4, fill: '#ffffff', stroke: '#16a34a', strokeWidth: 2.5 }}
                activeDot={{ r: 6, fill: '#ffffff', stroke: '#16a34a', strokeWidth: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default ScoreHistoryCard;
