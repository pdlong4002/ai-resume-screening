import React from 'react';
import { Sparkles, Lightbulb, CheckSquare } from 'lucide-react';
import type { MatchExplanation } from '../../types';
import { useLanguageStore } from '../../store';

export interface AiExplanationCardProps {
  explanation?: MatchExplanation;
}

export const AiExplanationCard: React.FC<AiExplanationCardProps> = ({
  explanation,
}) => {
  const { t } = useLanguageStore();

  if (!explanation) return null;

  return (
    <div className="bg-white rounded-3xl border border-emerald-100/80 p-7 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-emerald-50">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-emerald-600" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900">{t.screening.aiAssessment}</h3>
          <p className="text-[11px] text-slate-400">{t.screening.groundedAnalysis}</p>
        </div>
      </div>

      {/* Summary Paragraph */}
      {explanation.summary && (
        <div className="p-4 rounded-2xl bg-emerald-50/30 border border-emerald-100/60 text-xs text-slate-700 leading-relaxed font-normal">
          {explanation.summary}
        </div>
      )}

      {/* Suggestions List */}
      {explanation.suggestions && explanation.suggestions.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider text-slate-500">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            {t.screening.recommendations}
          </h4>
          <div className="space-y-2">
            {explanation.suggestions.map((suggestion, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-100/80 text-xs text-slate-700 leading-relaxed"
              >
                <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{suggestion}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AiExplanationCard;
