import React from 'react';
import type { ScoreBreakdown } from '../../types';

export interface ScoreBreakdownBarsProps {
  breakdown?: ScoreBreakdown;
  weightsUsed?: Record<string, number>;
}

export const ScoreBreakdownBars: React.FC<ScoreBreakdownBarsProps> = ({
  breakdown,
  weightsUsed,
}) => {
  const items = [
    {
      key: 'skill',
      label: 'Technical Skills',
      score: breakdown?.skill ?? 0,
      weight: weightsUsed?.skill != null ? `${Math.round(weightsUsed.skill * 100)}%` : '45%',
      color: 'bg-[#2e7d52]',
    },
    {
      key: 'semantic',
      label: 'Semantic Relevance',
      score: breakdown?.semantic ?? 0,
      weight: weightsUsed?.semantic != null ? `${Math.round(weightsUsed.semantic * 100)}%` : '25%',
      color: 'bg-teal-600',
    },
    {
      key: 'experience',
      label: 'Experience & History',
      score: breakdown?.experience ?? 0,
      weight: weightsUsed?.experience != null ? `${Math.round(weightsUsed.experience * 100)}%` : '20%',
      color: 'bg-emerald-500',
    },
    {
      key: 'education',
      label: 'Education Level',
      score: breakdown?.education ?? 0,
      weight: weightsUsed?.education != null ? `${Math.round(weightsUsed.education * 100)}%` : '10%',
      color: 'bg-slate-400',
    },
  ];

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.key} className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700">
              {item.label}{' '}
              <span className="text-[11px] font-normal text-slate-400">
                ({item.weight})
              </span>
            </span>
            <span className="font-bold text-slate-900">{item.score} / 100</span>
          </div>

          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${item.color}`}
              style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default ScoreBreakdownBars;
