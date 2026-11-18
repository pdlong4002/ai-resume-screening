import React from 'react';
import type { ScoreBreakdown } from '../../types';
import { useLanguageStore } from '../../store';

export interface ScoreBreakdownBarsProps {
  breakdown?: ScoreBreakdown;
  weightsUsed?: Record<string, number>;
}

type ComponentKey = 'skill' | 'semantic' | 'experience' | 'education';

const DEFAULT_WEIGHTS: Record<ComponentKey, string> = {
  skill: '45%',
  semantic: '25%',
  experience: '20%',
  education: '10%',
};

/** Breakdown 4 thành phần của điểm (U6d): điểm từng phần + trọng số engine đã dùng. */
export const ScoreBreakdownBars: React.FC<ScoreBreakdownBarsProps> = ({ breakdown, weightsUsed }) => {
  const { t } = useLanguageStore();

  const labels: Record<ComponentKey, string> = {
    skill: t.scoreBreakdown.technicalSkills,
    semantic: t.scoreBreakdown.semanticRelevance,
    experience: t.scoreBreakdown.experienceHistory,
    education: t.scoreBreakdown.educationLevel,
  };

  // null = thành phần "không áp dụng" (thiếu dữ liệu): backend đã loại nó và chia lại trọng số,
  // nên không được hiển thị như 0 điểm.
  const hasBreakdown = breakdown != null;
  const items = (Object.keys(labels) as ComponentKey[]).map((key) => {
    const raw = breakdown?.[key];
    const notApplicable = hasBreakdown && raw == null;
    const weightValue = weightsUsed?.[key];
    return {
      key,
      label: labels[key],
      score: Math.max(0, Math.min(100, raw ?? 0)),
      notApplicable,
      weight: notApplicable ? '—' : weightValue != null ? `${Math.round(weightValue * 100)}%` : DEFAULT_WEIGHTS[key],
    };
  });

  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.key} className="flex flex-col gap-1.5" title={item.notApplicable ? t.scoreBreakdown.notApplicableHint : undefined}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-semibold text-ink">
              {item.label} <span className="text-xs font-normal text-muted">({item.weight})</span>
            </span>
            {item.notApplicable ? (
              <span className="text-xs font-semibold text-muted">{t.scoreBreakdown.notApplicable}</span>
            ) : (
              <span className="font-bold tabular-nums text-ink">{item.score} / 100</span>
            )}
          </div>
          <div
            role="progressbar"
            aria-label={item.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={item.notApplicable ? undefined : item.score}
            aria-valuetext={item.notApplicable ? t.scoreBreakdown.notApplicableHint : `${item.score}/100`}
            className="h-2.5 w-full overflow-hidden rounded-full bg-brand-100"
          >
            {!item.notApplicable && (
              <div
                className="h-full rounded-full bg-brand-600 motion-safe:transition-[width] motion-safe:duration-700"
                style={{ width: `${item.score}%` }}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

export default ScoreBreakdownBars;
