import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import { pipelineService } from '../../services';
import type { InterviewFeedbackRequest, InterviewRecommendation, JobApplicationResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Select, Textarea } from '../../ui';
import { pipelineKey } from './pipelineUtils';

type Criterion = 'technical' | 'problemSolving' | 'communication' | 'attitude';
const CRITERIA: Criterion[] = ['technical', 'problemSolving', 'communication', 'attitude'];
const RECOMMENDATIONS: InterviewRecommendation[] = ['STRONG_YES', 'YES', 'NO', 'STRONG_NO'];
const SCORES = [1, 2, 3, 4, 5];

/** N25 (G129): phiếu đánh giá phỏng vấn trong ngăn kéo thẻ. Chỉ bên tuyển dụng thấy; lỗi hiện tại chỗ (dialog). */
export const InterviewFeedbackSection: React.FC<{ card: JobApplicationResponse; jdId: number }> = ({ card, jdId }) => {
  const tf = useLanguageStore().t.interviewFeedback;
  const queryClient = useQueryClient();
  const fb = card.interviewFeedback;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<InterviewFeedbackRequest>({
    technical: fb?.technical ?? 3,
    problemSolving: fb?.problemSolving ?? 3,
    communication: fb?.communication ?? 3,
    attitude: fb?.attitude ?? 3,
    recommendation: fb?.recommendation ?? 'YES',
    comment: fb?.comment ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(false);
    try {
      await pipelineService.saveInterviewFeedback(card.id, { ...form, comment: form.comment?.trim() || undefined });
      queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) });
      setEditing(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3" aria-labelledby={`feedback-${card.id}`}>
      <h3 id={`feedback-${card.id}`} className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <ClipboardCheck className="size-4 text-brand-700" aria-hidden="true" />
        {tf.title}
      </h3>
      <p className="text-xs text-muted">{tf.privateNote}</p>

      {!editing && (
        <div className="flex flex-col gap-2 rounded-control border border-line px-3 py-2.5 text-sm">
          {fb ? (
            <>
              <p className="font-semibold text-ink">
                {tf.average.replace('{avg}', String(fb.average))} · {tf.recommendations[fb.recommendation]}
              </p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                {CRITERIA.map((c) => (
                  <div key={c} className="flex justify-between gap-2">
                    <dt className="text-muted">{tf.criteria[c]}</dt>
                    <dd className="font-semibold tabular-nums text-ink">{fb[c]}/5</dd>
                  </div>
                ))}
              </dl>
              {fb.comment && <p className="whitespace-pre-line text-ink-soft">{fb.comment}</p>}
            </>
          ) : (
            <p className="text-muted">{tf.none}</p>
          )}
          <Button size="sm" variant="secondary" className="self-start" onClick={() => setEditing(true)}>
            {fb ? tf.edit : tf.score}
          </Button>
        </div>
      )}

      {editing && (
        <form onSubmit={save} className="flex flex-col gap-3">
          <p className="text-xs text-muted">{tf.scale}</p>
          <div className="grid grid-cols-2 gap-3">
            {CRITERIA.map((c) => (
              <Select
                key={c}
                label={tf.criteria[c]}
                value={String(form[c])}
                onChange={(e) => setForm((f) => ({ ...f, [c]: Number(e.target.value) }))}
                options={SCORES.map((s) => ({ value: String(s), label: String(s) }))}
              />
            ))}
          </div>
          <Select
            label={tf.recommendation}
            value={form.recommendation}
            onChange={(e) => setForm((f) => ({ ...f, recommendation: e.target.value as InterviewRecommendation }))}
            options={RECOMMENDATIONS.map((r) => ({ value: r, label: tf.recommendations[r] }))}
          />
          <Textarea
            label={tf.comment}
            maxLength={2000}
            rows={3}
            value={form.comment ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
          />
          {error && <p className="text-sm text-danger-600">{tf.error}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy}>
              {tf.save}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={busy}>
              {tf.cancel}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
};

export default InterviewFeedbackSection;
