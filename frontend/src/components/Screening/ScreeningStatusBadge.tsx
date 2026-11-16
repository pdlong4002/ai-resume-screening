import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle } from 'lucide-react';
import type { ScreeningStatus } from '../../types';
import { useLanguageStore } from '../../store';

export interface ScreeningStatusBadgeProps {
  status: ScreeningStatus;
}

/** Badge trạng thái phiên screening, dùng chung cho danh sách và trang chi tiết (G29). */
export const ScreeningStatusBadge: React.FC<ScreeningStatusBadgeProps> = ({ status }) => {
  const { t } = useLanguageStore();
  const base = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border';

  switch (status) {
    case 'COMPLETED':
      return (
        <span className={`${base} bg-emerald-50 text-emerald-700 border-emerald-200`}>
          <CheckCircle2 className="w-3 h-3" />
          <span>{t.batchStatus.completed}</span>
        </span>
      );
    case 'PARTIAL':
      return (
        <span className={`${base} bg-orange-50 text-orange-700 border-orange-200`} title={t.batchStatus.partialHint}>
          <AlertTriangle className="w-3 h-3" />
          <span>{t.batchStatus.partial}</span>
        </span>
      );
    case 'FAILED':
      return (
        <span className={`${base} bg-rose-50 text-rose-700 border-rose-200`}>
          <XCircle className="w-3 h-3" />
          <span>{t.batchStatus.failed}</span>
        </span>
      );
    default:
      return (
        <span className={`${base} bg-amber-50 text-amber-700 border-amber-200 animate-pulse`}>
          <Clock className="w-3 h-3" />
          <span>{t.batchStatus.processing}</span>
        </span>
      );
  }
};

export default ScreeningStatusBadge;
