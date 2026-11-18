import React from 'react';
import { useLanguageStore } from '../../store';
import { Badge, cn, type BadgeTone } from '../../ui';

export interface ScoreCircleProps {
  score: number;
  size?: number;
  strokeWidth?: number;
}

type Level = { stroke: string; text: string; tone: BadgeTone; key: 'levelHigh' | 'levelGood' | 'levelModerate' | 'levelLow' };

/** Ngưỡng mức khớp: ≥85 cao, ≥75 tốt, ≥50 trung bình, còn lại thấp. */
const levelOf = (score: number): Level => {
  if (score >= 85) return { stroke: 'stroke-brand-700', text: 'text-brand-800', tone: 'success', key: 'levelHigh' };
  if (score >= 75) return { stroke: 'stroke-brand-500', text: 'text-brand-700', tone: 'brand', key: 'levelGood' };
  if (score >= 50) return { stroke: 'stroke-warning-700', text: 'text-warning-700', tone: 'warning', key: 'levelModerate' };
  return { stroke: 'stroke-danger-600', text: 'text-danger-700', tone: 'danger', key: 'levelLow' };
};

/** Vòng điểm tổng 0–100 kèm nhãn mức khớp (U6d). */
export const ScoreCircle: React.FC<ScoreCircleProps> = ({ score, size = 140, strokeWidth = 10 }) => {
  const { t } = useLanguageStore();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const offset = circumference - (clamped / 100) * circumference;
  const level = levelOf(clamped);
  const label = t.matchResult[level.key];

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        role="img"
        aria-label={`${clamped}/100 · ${label}`}
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            className="stroke-brand-100"
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={cn(level.stroke, 'motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700')}
            fill="transparent"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
          <span className={cn('font-extrabold tabular-nums tracking-tight', size >= 120 ? 'text-4xl' : 'text-2xl', level.text)}>
            {clamped}
          </span>
          <span className="text-xs font-semibold text-muted">/ 100</span>
        </div>
      </div>
      <Badge tone={level.tone}>{label}</Badge>
    </div>
  );
};

export default ScoreCircle;
