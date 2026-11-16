import React from 'react';
import type { ScoreBreakdown } from '../../types';
import { useLanguageStore } from '../../store';

export interface ScoreBreakdownBarsProps {
  breakdown?: ScoreBreakdown;
  weightsUsed?: Record<string, number>;
}

type ComponentKey = 'skill' | 'semantic' | 'experience' | 'education';

export const ScoreBreakdownBars: React.FC<ScoreBreakdownBarsProps> = ({
  breakdown,
  weightsUsed,
}) => {
  const { t } = useLanguageStore();

  const definitions: { key: ComponentKey; label: string; defaultWeight: string; color: string }[] = [
    { key: 'skill', label: t.scoreBreakdown.technicalSkills, defaultWeight: '45%', color: 'bg-[#2e7d52]' },
    { key: 'semantic', label: t.scoreBreakdown.semanticRelevance, defaultWeight: '25%', color: 'bg-teal-600' },
    { key: 'experience', label: t.scoreBreakdown.experienceHistory, defaultWeight: '20%', color: 'bg-emerald-500' },
    { key: 'education', label: t.scoreBreakdown.educationLevel, defaultWeight: '10%', color: 'bg-slate-400' },
  ];

  // null = thành phần "không áp dụng" (thiếu dữ liệu): backend đã loại nó và chia lại trọng số,
  // nên không được hiển thị như 0 điểm.
  const hasBreakdown = breakdown != null;
  const items = definitions.map((def) => {
    const raw = breakdown?.[def.key];
    const notApplicable = hasBreakdown && raw == null;
    const weightValue = weightsUsed?.[def.key];
    return {
      ...def,
      score: raw ?? 0,
      notApplicable,
      weight: notApplicable
        ? '—'
        : weightValue != null
          ? `${Math.round(weightValue * 100)}%`
          : def.defaultWeight,
    };
  });

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div
          key={item.key}
          className="space-y-1.5"
          title={item.notApplicable ? t.scoreBreakdown.notApplicableHint : undefined}
        >
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700">
              {item.label}{' '}
              <span className="text-[11px] font-normal text-slate-400">
                ({item.weight})
              </span>
            </span>
            {item.notApplicable ? (
              <span className="font-medium text-slate-400 italic">{t.scoreBreakdown.notApplicable}</span>
            ) : (
              <span className="font-bold text-slate-900">{item.score} / 100</span>
            )}
          </div>

          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            {!item.notApplicable && (
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${item.color}`}
                style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ScoreBreakdownBars;
