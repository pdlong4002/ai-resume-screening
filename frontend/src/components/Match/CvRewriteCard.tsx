import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowDown, Copy, PenLine } from 'lucide-react';
import { matchingService } from '../../services';
import type { CvRewriteSuggestion } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, Button, Card, CardBody, CardHeader } from '../../ui';

export interface CvRewriteCardProps {
  matchId: number;
}

/**
 * N2 (G77): gợi ý viết lại dòng CV cho JD của match. Chỉ gọi AI khi bấm (mutation, không tự chạy) vì mỗi lần là một
 * lần gọi Gemini. Backend đã loại bản viết lại thêm skill / con số mới; ở đây chỉ hiển thị và cho sao chép.
 */
export const CvRewriteCard: React.FC<CvRewriteCardProps> = ({ matchId }) => {
  const { t } = useLanguageStore();
  const tr = t.matchResult.rewrite;
  // N23: lần đầu lấy bản đã lưu (nếu có); "Thử lại" mới gọi AI tạo bản mới
  const rewrite = useMutation({ mutationFn: (refresh: boolean) => matchingService.rewriteSuggestions(matchId, refresh) });
  const errorMessage = (rewrite.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message;
  const data = rewrite.data;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <PenLine className="size-4 text-brand-700" aria-hidden="true" />
            {tr.title}
          </span>
        }
        description={tr.description}
        actions={
          <Button size="sm" variant={data ? 'secondary' : 'primary'} loading={rewrite.isPending} onClick={() => rewrite.mutate(data != null)}>
            {rewrite.isPending ? tr.loading : data ? tr.regenerate : tr.generate}
          </Button>
        }
      />
      {(data || rewrite.isError) && (
        <CardBody className="flex flex-col gap-4" aria-live="polite">
          {rewrite.isError && <p className="text-sm text-danger-600">{errorMessage || tr.error}</p>}
          {data?.saved && <p className="text-xs text-muted">{tr.savedNote}</p>}

          {data && data.suggestions.length === 0 && <p className="text-sm text-muted">{tr.empty}</p>}

          {data && data.suggestions.length > 0 && (
            <>
              <p className="text-xs text-muted">{tr.reviewNote}</p>
              <ul className="flex flex-col gap-3">
                {data.suggestions.map((s, i) => (
                  <SuggestionItem key={i} suggestion={s} />
                ))}
              </ul>
            </>
          )}

          {data && data.missingSkills.length > 0 && (
            <section className="flex flex-col gap-2 rounded-control border border-line px-3.5 py-3">
              <h3 className="text-sm font-bold text-ink">{tr.missingTitle}</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.missingSkills.map((skill) => (
                  <Badge key={skill} tone="warning">
                    {skill}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted">{tr.missingHint}</p>
            </section>
          )}
        </CardBody>
      )}
    </Card>
  );
};

const SuggestionItem: React.FC<{ suggestion: CvRewriteSuggestion }> = ({ suggestion }) => {
  const { t } = useLanguageStore();
  const tr = t.matchResult.rewrite;
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(suggestion.rewritten);
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <li className="flex flex-col gap-2 rounded-control border border-line px-3.5 py-3">
      <p className="text-xs font-semibold text-muted">
        {tr.sections[suggestion.section]}
        {suggestion.source && ` · ${suggestion.source}`}
      </p>
      <div>
        <p className="text-xs font-semibold text-muted">{tr.original}</p>
        <p className="text-sm text-ink-soft line-through decoration-line">{suggestion.original}</p>
      </div>
      <ArrowDown className="size-4 text-muted" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-brand-700">{tr.suggestion}</p>
          <p className="text-sm font-medium text-ink">{suggestion.rewritten}</p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          leftIcon={<Copy className="size-4" aria-hidden="true" />}
          onClick={copy}
          aria-live="polite"
        >
          {copied === 'ok' ? tr.copied : copied === 'failed' ? tr.copyFailed : tr.copy}
        </Button>
      </div>
    </li>
  );
};

export default CvRewriteCard;
