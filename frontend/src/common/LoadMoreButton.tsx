import React from 'react';
import { useLanguageStore } from '../store';
import { Button } from '../ui';

export interface LoadMoreButtonProps {
  shown: number;
  total: number;
  loading?: boolean;
  onClick: () => void;
}

/** Nút "Tải thêm" cho danh sách phân trang ở backend (G35, U8). Ẩn khi đã hiện hết. */
export const LoadMoreButton: React.FC<LoadMoreButtonProps> = ({ shown, total, loading = false, onClick }) => {
  const { t } = useLanguageStore();
  if (total <= shown) return null;

  return (
    <div className="flex flex-col items-center gap-1.5 pt-2">
      <Button variant="secondary" loading={loading} onClick={onClick}>
        {t.common.loadMore}
      </Button>
      <span className="text-xs text-muted" aria-live="polite">
        {t.common.showingCount.replace('{shown}', String(shown)).replace('{total}', String(total))}
      </span>
    </div>
  );
};

export default LoadMoreButton;
