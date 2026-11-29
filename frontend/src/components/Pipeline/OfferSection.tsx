import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { pipelineService } from '../../services';
import type { JobApplicationResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, Button, Input, Textarea } from '../../ui';
import { historyKey, pipelineKey } from './pipelineUtils';
import { MessageTemplatePicker } from './MessageTemplatePicker';

export interface OfferSectionProps {
  card: JobApplicationResponse;
  jdId: number;
  /** F24: mỗi lần tăng (kéo / chọn Offer) thì cuộn tới form gửi offer và đặt con trỏ vào ô đầu; 0 = không làm gì */
  focusSignal?: number;
}

/** Ngày YYYY-MM-DD (ô date) → cuối ngày đó theo giờ máy, dạng ISO: chọn "hôm nay" vẫn là hạn ở tương lai. */
const endOfDayIso = (date: string) => new Date(`${date}T23:59:59`).toISOString();

/**
 * N18f: khu offer trong ngăn kéo thẻ.
 * - Hồ sơ còn ở bước đang chạy, không có offer đang chờ (hoặc offer đã quá hạn): form gửi offer (F24: mọi bước,
 *   gửi xong thẻ sang cột Offer).
 * - Offer đang chờ: chi tiết + Rút offer; CV không có tài khoản ứng viên thì thêm nút ghi nhận kết quả.
 * Lỗi hiện tại chỗ (ngăn kéo là dialog, toast sẽ nằm dưới nền mờ).
 */
export const OfferSection: React.FC<OfferSectionProps> = ({ card, jdId, focusSignal = 0 }) => {
  const { t, lang } = useLanguageStore();
  const tc = t.pipelineCard;
  const queryClient = useQueryClient();
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const offer = card.offer;
  const pending = offer?.status === 'SENT' && !offer.expired;
  const ended = card.status === 'HIRED' || card.status === 'REJECTED';
  const canSend = !ended && !pending;
  const noAccount = card.candidateId == null;
  const formRef = useRef<HTMLFormElement>(null);

  // Chỉ chạm DOM (cuộn + focus), không đổi state
  useEffect(() => {
    if (focusSignal === 0 || !formRef.current) return;
    formRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    formRef.current.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, [focusSignal]);

  const [startDate, setStartDate] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [salary, setSalary] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) });
    queryClient.invalidateQueries({ queryKey: historyKey(card.id) });
    queryClient.invalidateQueries({ queryKey: ['applications', 'jd', jdId] });
  };

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(false);
    try {
      await action();
      refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    run(() =>
      pipelineService.sendOffer(card.id, {
        startDate: startDate || undefined,
        expiresAt: expiresAt ? endOfDayIso(expiresAt) : undefined,
        salaryText: salary.trim() || undefined,
        note: message.trim() || undefined,
      }),
    );
  };

  const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(locale) : '—');

  return (
    <section aria-labelledby={`offer-${card.id}`} className="flex flex-col gap-3 rounded-card border border-brand-300 bg-brand-50 p-4">
      <h3 id={`offer-${card.id}`} className="text-sm font-bold text-ink">
        {tc.offerTitle}
      </h3>

      {offer && (
        <div className="flex flex-col gap-2 rounded-control bg-surface p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={offer.status === 'ACCEPTED' ? 'success' : offer.status === 'SENT' && !offer.expired ? 'warning' : 'neutral'}>
              {offer.expired ? tc.offerStatus.EXPIRED : tc.offerStatus[offer.status]}
            </Badge>
            <span className="text-xs text-muted">{tc.offerSentAt.replace('{date}', fmtDate(offer.sentAt))}</span>
          </div>
          <dl className="grid grid-cols-2 gap-2">
            <div>
              <dt className="text-xs text-muted">{tc.startDate}</dt>
              <dd className="font-semibold">{offer.startDate ? fmtDate(offer.startDate) : '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{tc.expiresAt}</dt>
              <dd className="font-semibold">{fmtDate(offer.expiresAt)}</dd>
            </div>
            {offer.salaryText && (
              <div className="col-span-2">
                <dt className="text-xs text-muted">{tc.salary}</dt>
                <dd className="font-semibold">{offer.salaryText}</dd>
              </div>
            )}
          </dl>
          {offer.note && <p className="whitespace-pre-line text-ink-soft">{offer.note}</p>}
          {offer.declineReason && (
            <p className="text-xs text-muted">
              {tc.declineReasonLabel}: {offer.declineReason}
            </p>
          )}
          {offer.expired && <p className="text-xs font-semibold text-warning-700">{tc.offerExpiredHint}</p>}
          {pending && (
            <div className="flex flex-wrap gap-2 pt-1">
              {noAccount && (
                <>
                  <Button size="sm" loading={busy} onClick={() => run(() => pipelineService.markOfferResponse(offer.id, true))}>
                    {tc.markAccepted}
                  </Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => pipelineService.markOfferResponse(offer.id, false))}>
                    {tc.markDeclined}
                  </Button>
                </>
              )}
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => pipelineService.withdrawOffer(offer.id))}>
                {tc.withdrawOffer}
              </Button>
            </div>
          )}
          {pending && noAccount && <p className="text-xs text-muted">{tc.noAccountHint}</p>}
        </div>
      )}

      {canSend ? (
        <form ref={formRef} onSubmit={send} className="flex flex-col gap-3">
          <p className="text-xs text-ink-soft">{tc.sendOfferHint}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input type="date" label={tc.startDate} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input type="date" label={tc.expiresAt} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </div>
          <Input label={tc.salary} maxLength={100} value={salary} onChange={(e) => setSalary(e.target.value)} />
          <MessageTemplatePicker kind="OFFER" candidateName={card.candidateName !== 'N/A' ? card.candidateName : null} jobTitle={card.jdTitle} onPick={setMessage} />
          <Textarea label={tc.message} rows={4} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <div className="flex justify-end">
            <Button type="submit" loading={busy}>
              {tc.sendOffer}
            </Button>
          </div>
        </form>
      ) : (
        ended && !offer && (
          <p className="text-xs text-muted">{card.status === 'HIRED' ? tc.offerEndedHired : tc.offerEndedRejected}</p>
        )
      )}

      {error && (
        <p role="alert" className="rounded-control bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {tc.saveFailed}
        </p>
      )}
    </section>
  );
};

export default OfferSection;
