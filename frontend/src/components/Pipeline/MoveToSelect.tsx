import React from 'react';
import type { JobApplicationResponse, JobApplicationStatus } from '../../types';
import { useLanguageStore } from '../../store';
import { Select } from '../../ui';
import { canMoveTo, hiredLockedFor, MOVE_TARGETS } from './pipelineUtils';

export interface MoveToSelectProps {
  card: JobApplicationResponse;
  name: string;
  disabled?: boolean;
  onMove: (target: JobApplicationStatus) => void;
}

/**
 * N18: "Chuyển sang…" cho bàn phím và màn hình nhỏ (thay cho kéo-thả). Chọn xong tự quay về dòng đầu.
 * Đã tuyển bị khóa với thẻ có tài khoản ứng viên (chỉ qua nhận offer).
 */
export const MoveToSelect: React.FC<MoveToSelectProps> = ({ card, name, disabled, onMove }) => {
  const { t } = useLanguageStore();
  const tp = t.pipelinePage;
  return (
    <Select
      aria-label={tp.moveLabel.replace('{name}', name)}
      value=""
      disabled={disabled}
      placeholder={tp.moveTo}
      containerClassName="min-w-0"
      className="h-8 pl-2 pr-8 text-xs font-semibold"
      onChange={(e) => {
        const target = e.target.value as JobApplicationStatus;
        if (target) onMove(target);
      }}
      options={MOVE_TARGETS.filter((s) => s !== card.status).map((s) => ({
        value: s,
        label: s === 'HIRED' && hiredLockedFor(card) ? `${tp.stages[s]} (${tp.hiredLocked})` : tp.stages[s],
        disabled: !canMoveTo(card, s),
      }))}
    />
  );
};

export default MoveToSelect;
