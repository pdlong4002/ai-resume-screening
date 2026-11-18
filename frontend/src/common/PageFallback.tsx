import React from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguageStore } from '../store';

/** Hiển thị trong lúc chunk của một page lazy-load đang tải (P6). */
export const PageFallback: React.FC = () => {
  const { t } = useLanguageStore();
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
      <Loader2 className="size-8 animate-spin text-brand-700" aria-hidden="true" />
      <span className="sr-only">{t.common.loading}</span>
    </div>
  );
};

export default PageFallback;
