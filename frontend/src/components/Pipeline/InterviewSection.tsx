import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { pipelineService } from '../../services';
import type { InterviewMode, JobApplicationResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Input, Select, Textarea } from '../../ui';
import { historyKey, pipelineKey } from './pipelineUtils';
import { MessageTemplatePicker } from './MessageTemplatePicker';

const MODES: InterviewMode[] = ['ONLINE', 'ONSITE', 'PHONE'];

/** ISO → giá trị ô datetime-local (giờ máy). */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

/**
 * N20 (G118): lịch phỏng vấn trong ngăn kéo thẻ. Đặt lịch cho thẻ chưa ở Phỏng vấn thì backend tự chuyển bước và báo
 * ứng viên. Lỗi hiện tại chỗ (ngăn kéo là dialog).
 */
export const InterviewSection: React.FC<{ card: JobApplicationResponse; jdId: number }> = ({ card, jdId }) => {
  const { t, lang } = useLanguageStore();
  const ti = t.interview;
  const queryClient = useQueryClient();
  const interview = card.interview;
  const [editing, setEditing] = useState(false);
  const [at, setAt] = useState(interview ? toLocalInput(interview.at) : '');
  const [mode, setMode] = useState<InterviewMode>(interview?.mode ?? 'ONLINE');
  const [location, setLocation] = useState(interview?.location ?? '');
  const [message, setMessage] = useState(interview?.message ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (card.status === 'HIRED' || card.status === 'REJECTED') return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const when = new Date(at);
    if (!at || Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      setError(ti.mustBeFuture);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await pipelineService.scheduleInterview(card.id, {
        at: when.toISOString(),
        mode,
        location: location.trim() || undefined,
        message: message.trim() || undefined,
      });
      queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) });
      queryClient.invalidateQueries({ queryKey: historyKey(card.id) });
      setEditing(false);
    } catch {
      setError(ti.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3" aria-labelledby={`interview-${card.id}`}>
      <h3 id={`interview-${card.id}`} className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <CalendarClock className="size-4 text-brand-700" aria-hidden="true" />
        {ti.title}
      </h3>

      {!editing && (
        <div className="flex flex-col gap-2 rounded-control border border-line px-3 py-2.5 text-sm">
          {interview ? (
            <>
              <p className="font-semibold text-ink">
                {new Date(interview.at).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'full', timeStyle: 'short' })}
                {' · '}
                {ti.modes[interview.mode]}
              </p>
              {interview.location && <p className="break-all text-ink-soft">{interview.location}</p>}
              {interview.message && <p className="whitespace-pre-line text-muted">{interview.message}</p>}
            </>
          ) : (
            <p className="text-muted">{ti.none}</p>
          )}
          <Button size="sm" variant="secondary" className="self-start" onClick={() => setEditing(true)}>
            {interview ? ti.reschedule : ti.schedule}
          </Button>
        </div>
      )}

      {editing && (
        <form onSubmit={save} className="flex flex-col gap-3">
          <Input type="datetime-local" label={ti.at} required value={at} onChange={(e) => setAt(e.target.value)} />
          <Select
            label={ti.mode}
            value={mode}
            onChange={(e) => setMode(e.target.value as InterviewMode)}
            options={MODES.map((m) => ({ value: m, label: ti.modes[m] }))}
          />
          <Input label={ti.location} maxLength={500} value={location} onChange={(e) => setLocation(e.target.value)} />
          <MessageTemplatePicker kind="INTERVIEW" candidateName={card.candidateName !== 'N/A' ? card.candidateName : null} jobTitle={card.jdTitle} onPick={setMessage} />
          <Textarea label={ti.message} maxLength={1000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
          <p className="text-xs text-muted">{card.status === 'INTERVIEW' ? ti.notifiesCandidate : ti.movesToInterview}</p>
          {error && <p className="text-sm text-danger-600">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy}>
              {ti.save}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={busy}>
              {ti.cancel}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
};

export default InterviewSection;
