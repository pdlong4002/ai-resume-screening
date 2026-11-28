import React from 'react';
import { CalendarClock } from 'lucide-react';
import type { JobApplicationResponse, JobApplicationStatus } from '../../types';
import { useLanguageStore } from '../../store';
import { avatarSrc } from '../../utils';
import { Avatar, Badge, cn, type BadgeTone } from '../../ui';
import { MoveToSelect } from './MoveToSelect';
import { daysInStage, offerMissing, STALE_DAYS } from './pipelineUtils';

export interface PipelineCardProps {
  card: JobApplicationResponse;
  /** Bảng desktop cho kéo; mobile thì không */
  draggable?: boolean;
  busy?: boolean;
  onOpen: (card: JobApplicationResponse) => void;
  /** F24: mở ngăn kéo thẳng tới form gửi offer */
  onOpenOffer?: (card: JobApplicationResponse) => void;
  onMove: (card: JobApplicationResponse, target: JobApplicationStatus) => void;
  /** N32: tin đã đóng → không chuyển bước */
  readOnly?: boolean;
  onDragStart?: (card: JobApplicationResponse) => void;
  onDragEnd?: () => void;
}

const fitTone = (score: number): BadgeTone => (score >= 75 ? 'success' : score >= 50 ? 'warning' : 'danger');

/**
 * N18: một thẻ ứng viên trên bảng. Tên là nút mở ngăn kéo chi tiết; "Chuyển sang…" là ô chọn riêng
 * (không lồng trong nút). Kéo-thả chỉ là cách nhanh hơn, mọi việc vẫn làm được bằng bàn phím.
 */
export const PipelineCard: React.FC<PipelineCardProps> = ({ card, draggable, busy, onOpen, onOpenOffer, onMove, onDragStart, onDragEnd, readOnly = false }) => {
  const { t, lang } = useLanguageStore();
  const tp = t.pipelinePage;
  const name = card.candidateName && card.candidateName !== 'N/A' ? card.candidateName : card.resumeFilename || '—';
  const days = daysInStage(card);
  const stale = days > STALE_DAYS && card.status !== 'HIRED' && card.status !== 'REJECTED';
  const offer = card.offer;
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';

  return (
    <article
      draggable={draggable && !busy}
      onDragStart={(e) => {
        // Firefox chỉ bắt đầu kéo khi có dữ liệu
        e.dataTransfer.setData('text/plain', String(card.id));
        e.dataTransfer.effectAllowed = 'move';
        onDragStart?.(card);
      }}
      onDragEnd={onDragEnd}
      aria-busy={busy || undefined}
      className={cn(
        'flex flex-col gap-2 rounded-control border border-line bg-surface p-3',
        draggable && 'cursor-grab active:cursor-grabbing',
        busy && 'opacity-60',
      )}
    >
      <div className="flex items-start gap-2.5">
        <Avatar name={card.candidateName} src={avatarSrc(card.candidateAvatarUrl)} size="sm" />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpen(card)}
            aria-label={tp.openCard.replace('{name}', name)}
            className="block max-w-full cursor-pointer truncate text-left text-sm font-bold text-ink hover:text-brand-800 hover:underline"
          >
            {name}
          </button>
          {card.source && <p className="text-xs text-muted">{tp.sources[card.source]}</p>}
          {/* F26: không gắn tài khoản ứng viên → recruiter tự ghi nhận (vào thẳng Đã tuyển được) */}
          {card.candidateId == null && (
            <p className="text-xs text-muted" title={tp.uploadedHint}>
              {tp.uploadedShort}
            </p>
          )}
        </div>
        {card.fit && (
          <Badge tone={fitTone(card.fit.score)} className="tabular-nums" title={t.fitReport.title}>
            <span className="sr-only">{t.fitReport.title}: </span>
            {card.fit.score}
          </Badge>
        )}
      </div>

      {offer && offer.status === 'SENT' && (
        <p className={cn('rounded-chip px-2 py-1 text-xs font-semibold', offer.expired ? 'bg-danger-50 text-danger-700' : 'bg-warning-50 text-warning-700')}>
          {offer.expired
            ? tp.offerExpired
            : offer.expiresAt
              ? tp.offerPendingUntil.replace('{date}', new Date(offer.expiresAt).toLocaleDateString(locale))
              : tp.offerPending}
        </p>
      )}
      {card.interviewFeedback && (
        <p className="text-xs font-semibold text-ink-soft">
          {t.interviewFeedback.onCard
            .replace('{avg}', String(card.interviewFeedback.average))
            .replace('{rec}', t.interviewFeedback.recommendations[card.interviewFeedback.recommendation])}
        </p>
      )}
      {card.interview && card.status === 'INTERVIEW' && (
        <p className="flex items-center gap-1 text-xs font-semibold text-brand-800">
          <CalendarClock className="size-3.5" aria-hidden="true" />
          {t.interview.onCard.replace(
            '{date}',
            new Date(card.interview.at).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'short', timeStyle: 'short' }),
          )}
        </p>
      )}
      {offerMissing(card) && (
        // F24: thẻ đã ở cột Offer nhưng chưa có offer đang chờ: nói rõ và đưa tới form
        <p className="flex flex-wrap items-center justify-between gap-1 rounded-chip bg-warning-50 px-2 py-1 text-xs font-semibold text-warning-700">
          {tp.noOffer}
          {onOpenOffer && (
            <button
              type="button"
              onClick={() => onOpenOffer(card)}
              className="cursor-pointer font-bold text-brand-800 underline underline-offset-2"
            >
              {tp.sendOfferNow}
            </button>
          )}
        </p>
      )}
      {card.status === 'REJECTED' && card.rejectionReason && (
        <p className="text-xs text-muted">{tp.reasons[card.rejectionReason]}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn('text-xs', stale ? 'font-bold text-warning-700' : 'text-muted')} title={stale ? tp.stale : undefined}>
          {days === 0 ? tp.today : tp.daysInStage.replace('{days}', String(days))}
          {stale && <span className="sr-only"> ({tp.stale})</span>}
        </span>
        {!readOnly && <MoveToSelect card={card} name={name} disabled={busy} onMove={(target) => onMove(card, target)} />}
      </div>
    </article>
  );
};

export default PipelineCard;
