import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { authService, pipelineService } from '../../services';
import type { JobApplicationResponse } from '../../types';
import { useAuthStore, useLanguageStore } from '../../store';
import { Button, Input, Textarea } from '../../ui';
import { MessageTemplatePicker } from './MessageTemplatePicker';

const known = (v?: string | null) => (v && v !== 'N/A' ? v : '');

/**
 * N40 (G146): nhà tuyển dụng tự gửi email cho ứng viên của thẻ (kể cả CV tự tải lên). Người nhận điền sẵn, sửa được
 * (email AI đọc trong CV có thể sai); nội dung chọn từ mẫu tin nhắn. Ẩn khi máy chủ chưa cấu hình SMTP.
 * Lỗi / thành công báo tại chỗ vì ngăn kéo là dialog (toast bị nền che).
 */
export const EmailSection: React.FC<{ card: JobApplicationResponse }> = ({ card }) => {
  const { t, lang } = useLanguageStore();
  const te = t.candidateEmail;
  const company = useAuthStore().user?.company;
  const queryClient = useQueryClient();
  const options = useQuery({ queryKey: ['auth', 'options'], queryFn: () => authService.getOptions(), staleTime: 5 * 60_000 });
  const historyKey = ['pipeline', 'emails', card.id];
  const history = useQuery({ queryKey: historyKey, queryFn: () => pipelineService.getEmails(card.id), enabled: !!options.data?.passwordResetEnabled });

  const defaultSubject = [card.jdTitle, known(company)].filter(Boolean).join(' – ');
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(known(card.candidateEmail));
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // passwordResetEnabled = máy chủ có SMTP (cùng cấu hình MAIL_USERNAME)
  if (!options.data?.passwordResetEnabled) return null;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await pipelineService.sendEmail(card.id, { to: to.trim(), subject: subject.trim(), body: body.trim() });
      setStatus({ ok: true, text: te.sent.replace('{to}', to.trim()) });
      setBody('');
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: historyKey });
    } catch (err: unknown) {
      setStatus({ ok: false, text: (err as { response?: { data?: { message?: string } } }).response?.data?.message || te.failed });
    } finally {
      setBusy(false);
    }
  };

  const sent = history.data ?? [];

  return (
    <section className="flex flex-col gap-3" aria-labelledby={`email-${card.id}`}>
      <h3 id={`email-${card.id}`} className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <Mail className="size-4 text-brand-700" aria-hidden="true" />
        {te.title}
      </h3>

      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'text-sm text-brand-800' : 'text-sm text-danger-600'}>
          {status.text}
        </p>
      )}

      {open ? (
        <form onSubmit={send} className="flex flex-col gap-3">
          <Input
            type="email"
            label={te.to}
            hint={card.candidateId == null ? te.toHintCv : undefined}
            required
            maxLength={255}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <Input label={te.subject} required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
          <MessageTemplatePicker candidateName={known(card.candidateName)} jobTitle={card.jdTitle} onPick={setBody} />
          <Textarea label={te.body} required rows={6} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />
          <p className="text-xs text-muted">{te.replyHint}</p>
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy}>
              {te.send}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              {t.ui.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <Button size="sm" variant="secondary" className="self-start" leftIcon={<Mail className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>
          {te.compose}
        </Button>
      )}

      {sent.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-sm" aria-label={te.history}>
          {sent.map((m) => (
            <li key={m.id} className="rounded-control border border-line px-3 py-2">
              <p className="font-semibold text-ink">{m.subject}</p>
              <p className="text-xs text-muted">
                {te.historyLine
                  .replace('{to}', m.to)
                  .replace('{by}', m.sentByName || '—')
                  .replace('{date}', new Date(m.sentAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }))}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default EmailSection;
