import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, FileText } from 'lucide-react';
import { pipelineService } from '../../services';
import type { JobApplicationResponse, JobApplicationStatus, RejectionReason } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, Button, Drawer, Select, Skeleton, Textarea } from '../../ui';
import { FitReportCard } from '../Match';
import { ResumePdfPreviewModal } from '../Resume';
import { OfferSection } from './OfferSection';
import { InterviewSection } from './InterviewSection';
import { InterviewFeedbackSection } from './InterviewFeedbackSection';
import { MessageTemplatePicker } from './MessageTemplatePicker';
import { EmailSection } from './EmailSection';
import { canMoveTo, hiredLockedFor, historyKey, MOVE_TARGETS, pipelineKey, REJECTION_REASONS, wantsOfferForm } from './pipelineUtils';

export type DrawerIntent = 'reject' | 'offer' | null;

export interface PipelineCardDrawerProps {
  /** Thẻ đọc từ dữ liệu bảng hiện tại (không giữ bản sao), null = đóng */
  card: JobApplicationResponse | null;
  jdId: number;
  onClose: () => void;
  onMove: (applicationId: number, target: JobApplicationStatus, reason?: RejectionReason, message?: string) => Promise<void>;
  /** Mở ngăn kéo cho một việc cụ thể: "reject" mở sẵn phần chọn lý do, "offer" cuộn tới form gửi offer (F23, F24) */
  intent?: DrawerIntent;
}

/**
 * N18f: ngăn kéo chi tiết thẻ: đổi bước (loại kèm lý do), xem CV, Fit Report, offer, ghi chú nội bộ, lịch sử.
 * Ngăn kéo là dialog nên mọi lỗi hiện tại chỗ. Nội dung đặt key theo id thẻ để form làm mới khi mở thẻ khác.
 */
export const PipelineCardDrawer: React.FC<PipelineCardDrawerProps> = ({ card, jdId, onClose, onMove, intent = null }) => {
  const { t } = useLanguageStore();
  const name = card ? (card.candidateName && card.candidateName !== 'N/A' ? card.candidateName : card.resumeFilename || '—') : '';

  return (
    <Drawer
      open={card !== null}
      onClose={onClose}
      size="lg"
      title={name}
      description={
        card && (
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{t.pipelinePage.stages[card.status]}</Badge>
            {card.source && <Badge tone="info">{t.pipelinePage.sources[card.source]}</Badge>}
            {card.fit && <Badge tone="success">Fit {card.fit.score}/100</Badge>}
          </span>
        )
      }
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t.pipelineCard.close}
        </Button>
      }
    >
      {card && <DrawerBody key={`${card.id}-${intent ?? ''}`} card={card} name={name} jdId={jdId} onMove={onMove} intent={intent} />}
    </Drawer>
  );
};

const DrawerBody: React.FC<{
  card: JobApplicationResponse;
  name: string;
  jdId: number;
  onMove: PipelineCardDrawerProps['onMove'];
  intent: DrawerIntent;
}> = ({ card, name, jdId, onMove, intent }) => {
  const { t, lang } = useLanguageStore();
  const tc = t.pipelineCard;
  const tp = t.pipelinePage;
  const queryClient = useQueryClient();
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';

  const [pendingReject, setPendingReject] = useState(intent === 'reject');
  // F24: tăng để cuộn tới form gửi offer (mở từ bảng với ý định gửi offer, hoặc chọn "Offer" trong ô bước)
  const [offerSignal, setOfferSignal] = useState(intent === 'offer' ? 1 : 0);
  // F23: hủy sau khi tuyển có lý do riêng
  const [reason, setReason] = useState<RejectionReason>(
    card.rejectionReason ?? (card.status === 'HIRED' ? 'CANCELLED_AFTER_HIRE' : 'NOT_FIT'),
  );
  const [rejectMessage, setRejectMessage] = useState(card.rejectionMessage ?? '');
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState(false);
  const [note, setNote] = useState(card.recruiterNote ?? '');
  const [noteState, setNoteState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [showFit, setShowFit] = useState(false);
  const [showCv, setShowCv] = useState(false);

  const history = useQuery({
    queryKey: historyKey(card.id),
    queryFn: () => pipelineService.getHistory(card.id),
  });

  const move = async (target: JobApplicationStatus, why?: RejectionReason, message?: string) => {
    setMoving(true);
    setMoveError(false);
    try {
      await onMove(card.id, target, why, message);
      setPendingReject(false);
    } catch {
      setMoveError(true);
    } finally {
      setMoving(false);
    }
  };

  const saveNote = async () => {
    setNoteState('saving');
    try {
      await pipelineService.updateNote(card.id, note);
      setNoteState('saved');
      queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) });
    } catch {
      setNoteState('failed');
    }
  };

  const stageOf = (s?: JobApplicationStatus | null) => (s ? tp.stages[s] : '');

  return (
    <div className="flex flex-col gap-5">
      {card.candidateId == null && (
        <p className="rounded-control bg-info-50 px-3 py-2 text-sm text-info-700">{tp.uploadedHint}</p>
      )}
      {/* Bước + loại kèm lý do */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <Select
            label={tc.stage}
            containerClassName="min-w-52 flex-1"
            value={pendingReject ? 'REJECTED' : card.status}
            disabled={moving}
            onChange={(e) => {
              const target = e.target.value as JobApplicationStatus;
              if (target === 'REJECTED') {
                setPendingReject(true);
              } else if (wantsOfferForm(card, target)) {
                // F24: ứng viên có tài khoản sang Offer = gửi offer: đưa tới form, gửi xong thẻ mới đổi cột
                setPendingReject(false);
                setOfferSignal((n) => n + 1);
              } else {
                setPendingReject(false);
                if (target !== card.status) move(target);
              }
            }}
            options={MOVE_TARGETS.map((s) => ({
              value: s,
              // Câu nhắc khóa chỉ cho bước muốn tới, không cho bước đang đứng (F23)
              label: s === 'HIRED' && hiredLockedFor(card) ? `${tp.stages[s]} (${tp.hiredLocked})` : tp.stages[s],
              disabled: s !== card.status && !canMoveTo(card, s),
            }))}
          />
          <Button variant="secondary" leftIcon={<FileText className="size-4" aria-hidden="true" />} onClick={() => setShowCv(true)}>
            {tc.viewCv}
          </Button>
          <Button
            variant="ghost"
            aria-expanded={showFit}
            leftIcon={<ClipboardCheck className="size-4" aria-hidden="true" />}
            onClick={() => setShowFit((v) => !v)}
          >
            {showFit ? tc.hideFit : tc.fitReport}
          </Button>
        </div>

        {card.status === 'HIRED' && !pendingReject && <p className="text-xs text-muted">{tp.hiredOnlyReject}</p>}

        {(pendingReject || card.status === 'REJECTED') && (
          <div className="flex flex-col gap-3 rounded-control border border-line p-3">
            <Select
              label={tc.reason}
              value={reason}
              onChange={(e) => setReason(e.target.value as RejectionReason)}
              options={REJECTION_REASONS.map((r) => ({ value: r, label: tp.reasons[r] }))}
            />
            {/* N38: lời nhắn ứng viên thấy (chỉ khi thẻ gắn tài khoản ứng viên) */}
            {card.candidateId != null && (
              <>
                <MessageTemplatePicker kind="REJECTION" candidateName={name} jobTitle={card.jdTitle} onPick={setRejectMessage} />
                <Textarea
                  label={t.messageTemplates.rejectMessage}
                  hint={t.messageTemplates.rejectHint}
                  rows={4}
                  maxLength={1000}
                  value={rejectMessage}
                  onChange={(e) => setRejectMessage(e.target.value)}
                />
              </>
            )}
            <div className="flex justify-end">
              <Button
                variant="danger"
                loading={moving}
                disabled={card.status === 'REJECTED' && reason === card.rejectionReason && rejectMessage === (card.rejectionMessage ?? '')}
                onClick={() => move('REJECTED', reason, rejectMessage.trim() || undefined)}
              >
                {tc.rejectConfirm}
              </Button>
            </div>
          </div>
        )}
        {moving && (
          <p role="status" className="text-xs text-muted">
            {tc.saving}
          </p>
        )}
        {moveError && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {tp.moveFailed}
          </p>
        )}
      </div>

      {showFit && (card.fit ? <FitReportCard matchId={card.fit.matchId} /> : <p className="text-sm text-muted">{tc.noFit}</p>)}

      <InterviewSection card={card} jdId={jdId} />
      <InterviewFeedbackSection card={card} jdId={jdId} />
      <OfferSection card={card} jdId={jdId} focusSignal={offerSignal} />
      <EmailSection card={card} />

      {/* Ghi chú nội bộ */}
      <div className="flex flex-col gap-2">
        <Textarea
          label={tc.note}
          hint={tc.noteHint}
          rows={3}
          maxLength={5000}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            if (noteState !== 'idle') setNoteState('idle');
          }}
        />
        <div className="flex items-center justify-end gap-3">
          {noteState === 'saved' && (
            <span role="status" className="text-xs font-semibold text-brand-700">
              {tc.noteSaved}
            </span>
          )}
          {noteState === 'failed' && (
            <span role="alert" className="text-xs text-danger-700">
              {tc.saveFailed}
            </span>
          )}
          <Button size="sm" variant="secondary" loading={noteState === 'saving'} onClick={saveNote}>
            {tc.saveNote}
          </Button>
        </div>
      </div>

      {/* Lịch sử */}
      <section aria-labelledby={`history-${card.id}`} className="flex flex-col gap-2">
        <h3 id={`history-${card.id}`} className="text-sm font-bold text-ink">
          {tc.history}
        </h3>
        {history.isLoading ? (
          <Skeleton className="h-16" />
        ) : history.isError ? (
          <p role="alert" className="text-sm text-danger-700">
            {tc.historyFailed}
          </p>
        ) : (history.data ?? []).length === 0 ? (
          <p className="text-sm text-muted">{tc.historyEmpty}</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {[...(history.data ?? [])].reverse().map((e, i) => (
              <li key={`${e.createdAt}-${i}`} className="flex gap-3">
                <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-ink">
                    {e.fromStatus
                      ? tc.historyMoved.replace('{from}', stageOf(e.fromStatus)).replace('{to}', stageOf(e.toStatus))
                      : tc.historyCreated.replace('{stage}', stageOf(e.toStatus))}
                    {e.rejectionReason && ` · ${tp.reasons[e.rejectionReason]}`}
                  </span>
                  <span className="text-xs text-muted">
                    {new Date(e.createdAt).toLocaleString(locale)}
                    {e.actorName && ` · ${tc.historyBy.replace('{name}', e.actorName)}`}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {showCv && (
        <ResumePdfPreviewModal
          isOpen
          resumeId={card.resumeId}
          candidateName={name}
          candidateEmail={card.candidateEmail && card.candidateEmail !== 'N/A' ? card.candidateEmail : undefined}
          onClose={() => setShowCv(false)}
        />
      )}
    </div>
  );
};

export default PipelineCardDrawer;
