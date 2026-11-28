import React, { useState } from 'react';
import type { JobApplicationResponse, JobApplicationStatus, PipelineBoardResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { avatarSrc } from '../../utils';
import { Avatar, Badge, Button, cn, TabPanel, Tabs } from '../../ui';
import { PipelineCard } from './PipelineCard';
import { BOARD_STAGES, canMoveTo, hiredLockedFor, MOVE_TARGETS } from './pipelineUtils';

export interface PipelineBoardProps {
  board: PipelineBoardResponse;
  /** Lọc phía client (tìm kiếm, nguồn); trả true nếu thẻ được hiện */
  visible: (card: JobApplicationResponse) => boolean;
  busyIds: Set<number>;
  onOpen: (card: JobApplicationResponse) => void;
  /** F24: mở ngăn kéo thẳng tới form gửi offer */
  onOpenOffer: (card: JobApplicationResponse) => void;
  onMove: (card: JobApplicationResponse, target: JobApplicationStatus) => void;
  /** N32: tin đã đóng → bảng chỉ xem (không kéo-thả, không chuyển bước) */
  readOnly?: boolean;
  /** Hiện mục Đã tuyển / Đã loại (trang tắt / bật bằng ô chọn) */
  showHired?: boolean;
  showRejected?: boolean;
}

const SECTION_PREVIEW = 5;

/** "Xem tất cả (n)" / "Thu gọn" dưới mục Đã tuyển, Đã loại; ẩn khi không vượt quá số hiện sẵn. */
const ShowAllToggle: React.FC<{ total: number; expanded: boolean; onToggle: () => void }> = ({ total, expanded, onToggle }) => {
  const tp = useLanguageStore().t.pipelinePage;
  if (total <= SECTION_PREVIEW) return null;
  return (
    <Button variant="ghost" size="sm" className="mt-2" aria-expanded={expanded} onClick={onToggle}>
      {expanded ? tp.showLess : tp.showAll.replace('{count}', String(total))}
    </Button>
  );
};

const nameOf = (card: JobApplicationResponse) =>
  card.candidateName && card.candidateName !== 'N/A' ? card.candidateName : card.resumeFilename || '—';

/**
 * N18e/f + F24: bảng pipeline. Desktop: 5 cột đang chạy kéo-thả được (HTML5); bên dưới là 2 mục thu gọn:
 * "Đã tuyển" (danh sách gọn, vẫn thả vào được với thẻ được phép, thẻ bị khóa thì hiện lý do) và "Đã loại"
 * (không thả vào: loại qua "Chuyển sang…" / ngăn kéo để chọn lý do). Mobile (dưới md): mỗi bước một tab, không kéo.
 */
export const PipelineBoard: React.FC<PipelineBoardProps> = ({ board, visible, busyIds, onOpen, onOpenOffer, onMove, readOnly = false, showHired = true, showRejected = true }) => {
  const { t, lang } = useLanguageStore();
  const tp = t.pipelinePage;
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const [dragging, setDragging] = useState<JobApplicationResponse | null>(null);
  const [overStage, setOverStage] = useState<JobApplicationStatus | null>(null);
  const [mobileStage, setMobileStage] = useState<JobApplicationStatus>('APPLIED');
  const [showAllHired, setShowAllHired] = useState(false);
  const [showAllRejected, setShowAllRejected] = useState(false);

  const cardsOf = (status: JobApplicationStatus) =>
    (board.columns.find((c) => c.status === status)?.cards ?? []).filter(visible);

  const endDrag = () => {
    setDragging(null);
    setOverStage(null);
  };

  /** Props kéo-thả cho một vùng nhận thẻ (cột, mục Đã tuyển). */
  const dropProps = (stage: JobApplicationStatus) => {
    const accepts = dragging != null && canMoveTo(dragging, stage);
    return {
      accepts,
      handlers: {
        onDragOver: (e: React.DragEvent) => {
          if (dragging && overStage !== stage) setOverStage(stage);
          if (!accepts) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        },
        onDragLeave: (e: React.DragEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null) && overStage === stage) setOverStage(null);
        },
        onDrop: (e: React.DragEvent) => {
          e.preventDefault();
          const card = dragging;
          endDrag();
          if (card && canMoveTo(card, stage)) onMove(card, stage);
        },
      },
    };
  };

  const renderCards = (status: JobApplicationStatus, draggable: boolean) => {
    const cards = cardsOf(status);
    if (cards.length === 0) return <p className="px-1 py-2 text-xs text-muted">{tp.emptyColumn}</p>;
    return (
      <ul className="flex flex-col gap-2">
        {cards.map((card) => (
          <li key={card.id}>
            <PipelineCard
              card={card}
              draggable={draggable}
              busy={busyIds.has(card.id)}
              onOpen={onOpen}
              onOpenOffer={onOpenOffer}
              onMove={onMove}
              onDragStart={setDragging}
              onDragEnd={endDrag}
              readOnly={readOnly}
            />
          </li>
        ))}
      </ul>
    );
  };

  // F28: mục thu gọn chỉ hiện vài người mới vào bước gần nhất; tìm kiếm vẫn lọc trên toàn bộ
  const newestFirst = (cards: JobApplicationResponse[]) =>
    [...cards].sort((a, b) => (b.stageChangedAt ?? '').localeCompare(a.stageChangedAt ?? ''));
  const hiredAll = newestFirst(cardsOf('HIRED'));
  const rejectedAll = newestFirst(cardsOf('REJECTED'));
  const hired = showAllHired ? hiredAll : hiredAll.slice(0, SECTION_PREVIEW);
  const rejected = showAllRejected ? rejectedAll : rejectedAll.slice(0, SECTION_PREVIEW);
  const hiredDrop = dropProps('HIRED');
  const hiredBlocked = dragging != null && dragging.status !== 'HIRED' && hiredLockedFor(dragging);

  return (
    <>
      {/* Desktop */}
      <div className="hidden flex-col gap-3 md:flex">
        <div className="overflow-x-auto pb-1">
          <div className="grid min-w-280 grid-cols-5 gap-3">
            {BOARD_STAGES.map((stage) => {
              const { accepts, handlers } = dropProps(stage);
              const count = cardsOf(stage).length;
              return (
                <section
                  key={stage}
                  aria-labelledby={`pipeline-col-${stage}`}
                  {...handlers}
                  className={cn(
                    'flex min-h-96 flex-col gap-2 rounded-card border bg-surface-muted p-2.5 transition-colors',
                    accepts ? 'border-brand-300' : 'border-line',
                    accepts && overStage === stage && 'border-brand-500 bg-brand-50',
                  )}
                >
                  <h2 id={`pipeline-col-${stage}`} className="flex items-center justify-between px-1 text-sm font-bold text-ink">
                    <span>{tp.stages[stage]}</span>
                    <Badge tone="brand" className="tabular-nums">
                      {count}
                    </Badge>
                  </h2>
                  {renderCards(stage, !readOnly)}
                  {accepts && (
                    <p className="rounded-control border-2 border-dashed border-brand-300 p-3 text-center text-xs font-semibold text-brand-700">
                      {tp.dropHere}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        {/* F24: Đã tuyển thu gọn, vẫn là chỗ thả */}
        {showHired && (
        <details
          {...hiredDrop.handlers}
          className={cn(
            'rounded-card border bg-surface p-3 transition-colors',
            hiredDrop.accepts ? 'border-brand-300' : 'border-line',
            hiredDrop.accepts && overStage === 'HIRED' && 'border-brand-500 bg-brand-50',
          )}
        >
          <summary className="cursor-pointer text-sm font-bold text-ink">
            {tp.hiredSummary.replace('{count}', String(hiredAll.length))}
          </summary>
          {(hiredDrop.accepts || hiredBlocked) && (
            <p
              className={cn(
                'mt-2 rounded-control border-2 border-dashed p-2 text-center text-xs font-semibold',
                hiredDrop.accepts ? 'border-brand-300 text-brand-700' : 'border-warning-700/30 text-warning-700',
              )}
            >
              {hiredDrop.accepts ? tp.dropToHire : tp.hiredLockedDrop}
            </p>
          )}
          {hired.length === 0 ? (
            <p className="mt-2 text-xs text-muted">{tp.emptyColumn}</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y divide-line">
              {hired.map((card) => (
                <li key={card.id} className="flex items-center gap-3 py-2">
                  <Avatar name={card.candidateName} src={avatarSrc(card.candidateAvatarUrl)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{nameOf(card)}</p>
                    <p className="text-xs text-muted">
                      {card.source && `${tp.sources[card.source]} · `}
                      {card.offer?.startDate
                        ? tp.startsOn.replace('{date}', new Date(card.offer.startDate).toLocaleDateString(locale))
                        : tp.noStartDate}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" aria-label={tp.openCard.replace('{name}', nameOf(card))} onClick={() => onOpen(card)}>
                    {tp.openDetails}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <ShowAllToggle total={hiredAll.length} expanded={showAllHired} onToggle={() => setShowAllHired((v) => !v)} />
        </details>
        )}

        {showRejected && (
        <details className="rounded-card border border-line bg-surface p-3">
          <summary className="cursor-pointer text-sm font-bold text-ink">
            {tp.rejectedSummary.replace('{count}', String(rejectedAll.length))}
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {rejected.length === 0 ? (
              <p className="text-xs text-muted">{tp.emptyColumn}</p>
            ) : (
              rejected.map((card) => (
                <PipelineCard key={card.id} card={card} busy={busyIds.has(card.id)} onOpen={onOpen} onMove={onMove} readOnly={readOnly} />
              ))
            )}
          </div>
          <ShowAllToggle total={rejectedAll.length} expanded={showAllRejected} onToggle={() => setShowAllRejected((v) => !v)} />
        </details>
        )}
      </div>

      {/* Mobile */}
      <div className="flex flex-col gap-3 md:hidden">
        <Tabs<JobApplicationStatus>
          items={MOVE_TARGETS.filter((s) => (s !== 'HIRED' || showHired) && (s !== 'REJECTED' || showRejected)).map((s) => ({
            id: s,
            label: tp.stages[s],
            count: cardsOf(s).length,
          }))}
          value={mobileStage}
          onChange={setMobileStage}
          ariaLabel={tp.stagesLabel}
          idPrefix="pipeline-mobile"
        />
        <TabPanel tab={mobileStage} idPrefix="pipeline-mobile">
          {renderCards(mobileStage, false)}
        </TabPanel>
      </div>
    </>
  );
};

export default PipelineBoard;
