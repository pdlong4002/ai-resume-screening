import React from 'react';
import { parseJdText } from './jobPosting';

/**
 * Văn bản JD gốc trình bày lại cho dễ đọc: dòng tiêu đề mục ("Requirements", "Yêu cầu:"…) thành heading,
 * dòng gạch đầu dòng thành danh sách, còn lại là đoạn văn. Chỉ đổi cách hiển thị, chữ giữ nguyên.
 */
export const JdTextView: React.FC<{ text: string }> = ({ text }) => {
  const blocks = parseJdText(text);
  return (
    <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
      {blocks.map((b, i) =>
        b.kind === 'heading' ? (
          <h3 key={i} className={i === 0 ? 'text-base font-bold text-ink' : 'border-b border-line pb-1.5 text-sm font-bold text-ink'}>
            {b.text}
          </h3>
        ) : b.kind === 'list' ? (
          <ul key={i} className="-mt-1 flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-ink-soft marker:text-brand-600">
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className="-mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {b.text}
          </p>
        ),
      )}
    </div>
  );
};

export default JdTextView;
