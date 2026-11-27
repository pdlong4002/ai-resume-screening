import React from 'react';
import type { Recommendation } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge } from '../../ui';

/**
 * N26: danh sách gợi ý dùng chung (việc làm cho CV, ứng viên cho tin). `action` vẽ nút riêng cho từng dòng.
 * Điểm hiện bằng chữ + badge, không chỉ bằng màu.
 */
export const RecommendationList: React.FC<{
  items: Recommendation[];
  action: (item: Recommendation) => React.ReactNode;
}> = ({ items, action }) => {
  const { t } = useLanguageStore();
  const tr = t.recommendations;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5">
          <Badge tone={item.score >= 70 ? 'success' : item.score >= 50 ? 'warning' : 'neutral'} className="tabular-nums">
            {tr.score.replace('{score}', String(item.score))}
          </Badge>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-ink">
              <span className="truncate">{item.title}</span>
              {item.openProfile && <Badge tone="info">{t.openToRecruiters.badge}</Badge>}
            </p>
            {item.subtitle && <p className="truncate text-xs text-ink-soft">{item.subtitle}</p>}
            <p className="truncate text-xs text-muted">
              {item.matched.length > 0 && tr.matched.replace('{skills}', item.matched.join(', '))}
              {item.matched.length > 0 && item.missing.length > 0 && ' · '}
              {item.missing.length > 0 && tr.missing.replace('{skills}', item.missing.join(', '))}
            </p>
          </div>
          {action(item)}
        </li>
      ))}
    </ul>
  );
};

export default RecommendationList;
