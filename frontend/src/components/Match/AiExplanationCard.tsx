import React from 'react';
import { CheckSquare, Lightbulb, Sparkles } from 'lucide-react';
import type { MatchExplanation } from '../../types';
import { useLanguageStore } from '../../store';
import { Card, CardBody, CardHeader } from '../../ui';

export interface AiExplanationCardProps {
  explanation?: MatchExplanation;
}

/**
 * Giải thích của AI (U6e). AI chỉ diễn giải từ dữ liệu engine đã tính, không tự chấm điểm;
 * skill không có trong dữ liệu chấm điểm đã bị backend loại.
 */
export const AiExplanationCard: React.FC<AiExplanationCardProps> = ({ explanation }) => {
  const { t } = useLanguageStore();

  if (!explanation) return null;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand-700" aria-hidden="true" />
            {t.screening.aiAssessment}
          </span>
        }
        description={t.screening.groundedAnalysis}
      />
      <CardBody className="flex flex-col gap-5">
        {explanation.summary && (
          <p className="whitespace-pre-line rounded-control bg-surface-muted px-4 py-3 text-sm leading-relaxed text-ink-soft">
            {explanation.summary}
          </p>
        )}

        {explanation.suggestions && explanation.suggestions.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Lightbulb className="size-4 text-warning-700" aria-hidden="true" />
              {t.screening.recommendations}
            </h3>
            <ul className="flex flex-col gap-2">
              {explanation.suggestions.map((suggestion, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-control border border-line px-3.5 py-3 text-sm leading-relaxed text-ink-soft"
                >
                  <CheckSquare className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden="true" />
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </CardBody>
    </Card>
  );
};

export default AiExplanationCard;
