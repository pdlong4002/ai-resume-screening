import React, { useState } from 'react';
import type { JobApplicationResponse, JobApplicationStatus, PipelineBoardResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, cn, TabPanel, Tabs } from '../../ui';
import { PipelineCard } from './PipelineCard';
import { BOARD_STAGES, canMoveTo, MOVE_TARGETS } from './pipelineUtils';

export interface PipelineBoardProps {
  board: PipelineBoardResponse;
  /** Lọc phía client (tìm kiếm, nguồn); trả true nếu thẻ được hiện */
  visible: (card: JobApplicationResponse) => boolean;
  busyIds: Set<number>;
  onOpen: (card: JobApplicationResponse) => void;
  onMove: (card: JobApplicationResponse, target: JobApplicationStatus) => void;
}

/**
 * N18e/f: bảng pipeline. Desktop: 6 cột kéo-thả được (HTML5), cột Đã loại thu gọn bên dưới (không thả vào,
 * loại qua "Chuyển sang…" hoặc ngăn kéo để chọn lý do). Mobile (dưới md): mỗi bước một tab, không kéo.
 */
export const PipelineBoard: React.FC<PipelineBoardProps> = ({ board, visible, busyIds, onOpen, onMove }) => {
  const { t } = useLanguageStore();
  const tp = t.pipelinePage;
  const [dragging, setDragging] = useState<JobApplicationResponse | null>(null);
  const [overStage, setOverStage] = useState<JobApplicationStatus | null>(null);
  const [mobileStage, setMobileStage] = useState<JobApplicationStatus>('APPLIED');

  const cardsOf = (status: JobApplicationStatus) =>
    (board.columns.find((c) => c.status === status)?.cards ?? []).filter(visible);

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
              onMove={onMove}
              onDragStart={setDragging}
              onDragEnd={() => {
                setDragging(null);
                setOverStage(null);
              }}
            />
          </li>
        ))}
      </ul>
    );
  };

  const rejected = cardsOf('REJECTED');

  return (
    <>
      {/* Desktop */}
      <div className="hidden flex-col gap-3 md:flex">
        <div className="overflow-x-auto pb-1">
          <div className="grid min-w-315 grid-cols-6 gap-3">
            {BOARD_STAGES.map((stage) => {
              const accepts = dragging != null && canMoveTo(dragging, stage);
              const count = cardsOf(stage).length;
              return (
                <section
                  key={stage}
                  aria-labelledby={`pipeline-col-${stage}`}
                  onDragOver={(e) => {
                    if (!accepts) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (overStage !== stage) setOverStage(stage);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null) && overStage === stage) setOverStage(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const card = dragging;
                    setDragging(null);
                    setOverStage(null);
                    if (card && canMoveTo(card, stage)) onMove(card, stage);
                  }}
                  className={cn(
                    'flex min-h-96 flex-col gap-2 rounded-card border bg-surface-muted p-2.5 transition-colors',
                    accepts ? 'border-brand-300' : 'border-line',
                    overStage === stage && 'border-brand-500 bg-brand-50',
                  )}
                >
                  <h2 id={`pipeline-col-${stage}`} className="flex items-center justify-between px-1 text-sm font-bold text-ink">
                    <span>{tp.stages[stage]}</span>
                    <Badge tone="brand" className="tabular-nums">
                      {count}
                    </Badge>
                  </h2>
                  {renderCards(stage, true)}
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

        <details className="rounded-card border border-line bg-surface p-3">
          <summary className="cursor-pointer text-sm font-bold text-ink">
            {tp.rejectedSummary.replace('{count}', String(rejected.length))}
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {rejected.length === 0 ? (
              <p className="text-xs text-muted">{tp.emptyColumn}</p>
            ) : (
              rejected.map((card) => (
                <PipelineCard key={card.id} card={card} busy={busyIds.has(card.id)} onOpen={onOpen} onMove={onMove} />
              ))
            )}
          </div>
        </details>
      </div>

      {/* Mobile */}
      <div className="flex flex-col gap-3 md:hidden">
        <Tabs<JobApplicationStatus>
          items={MOVE_TARGETS.map((s) => ({ id: s, label: tp.stages[s], count: cardsOf(s).length }))}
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
