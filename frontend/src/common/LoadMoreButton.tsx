import React from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguageStore } from '../store';

export interface LoadMoreButtonProps {
  shown: number;
  total: number;
  loading?: boolean;
  onClick: () => void;
}

/** Nút "Tải thêm" cho danh sách phân trang ở backend (G35). Ẩn khi đã hiện hết. */
export const LoadMoreButton: React.FC<LoadMoreButtonProps> = ({ shown, total, loading = false, onClick }) => {
  const { t } = useLanguageStore();
  if (total <= shown) return null;

  return (
    <div className="flex flex-col items-center gap-1.5 pt-2">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-semibold text-[#174726] hover:bg-emerald-50 disabled:opacity-60 transition-colors"
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {t.common.loadMore}
      </button>
      <span className="text-[11px] text-slate-400">
        {t.common.showingCount.replace('{shown}', String(shown)).replace('{total}', String(total))}
      </span>
    </div>
  );
};

export default LoadMoreButton;
