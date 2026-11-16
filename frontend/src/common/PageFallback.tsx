import React from 'react';

/** Hiển thị trong lúc chunk của một page lazy-load đang tải (P6). */
export const PageFallback: React.FC = () => (
  <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#2e7d52]" />
  </div>
);

export default PageFallback;
