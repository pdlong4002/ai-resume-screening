import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ScreeningStatus } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge } from '../../ui';

export interface ScreeningStatusBadgeProps {
  status: ScreeningStatus;
}

/** Badge trạng thái phiên lọc hồ sơ, dùng chung cho danh sách và trang chi tiết (G29, U6h). Luôn có icon + chữ. */
export const ScreeningStatusBadge: React.FC<ScreeningStatusBadgeProps> = ({ status }) => {
  const { t } = useLanguageStore();

  switch (status) {
    case 'COMPLETED':
      return (
        <Badge tone="success">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          {t.batchStatus.completed}
        </Badge>
      );
    case 'PARTIAL':
      return (
        <Badge tone="warning" title={t.batchStatus.partialHint}>
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          {t.batchStatus.partial}
        </Badge>
      );
    case 'FAILED':
      return (
        <Badge tone="danger">
          <XCircle className="size-3.5" aria-hidden="true" />
          {t.batchStatus.failed}
        </Badge>
      );
    default:
      return (
        <Badge tone="info">
          <Clock className="size-3.5 motion-safe:animate-pulse" aria-hidden="true" />
          {t.batchStatus.processing}
        </Badge>
      );
  }
};

export default ScreeningStatusBadge;
