import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Copy } from 'lucide-react';
import { useLanguageStore } from '../../store';
import { buildBookmarklet } from '../../utils';
import { Button, Card } from '../../ui';

/**
 * N12 + N21: nút bookmarklet để kéo lên thanh dấu trang. React 19 chặn href "javascript:" trong JSX, nên gắn href qua
 * ref. Bấm ngay trong Screenly thì chỉ nhắc cách dùng; không kéo được thì sao chép mã để tự tạo dấu trang.
 */
export const BookmarkletCard: React.FC = () => {
  const tb = useLanguageStore().t.bookmarklet;
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    linkRef.current?.setAttribute('href', buildBookmarklet(window.location.origin));
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildBookmarklet(window.location.origin));
      setNotice(tb.copied);
    } catch {
      setNotice(tb.copyFailed);
    }
  };

  return (
    <Card className="p-4">
      <details>
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink">
          <Bookmark className="size-4 text-brand-700" aria-hidden="true" />
          {tb.title}
        </summary>
        <div className="mt-3 flex flex-col gap-2 text-sm text-ink-soft">
          <p>{tb.description}</p>
          <ol className="flex flex-col gap-1">
            <li>{tb.step1}</li>
            <li>{tb.step2}</li>
            <li>{tb.step3}</li>
          </ol>
          <div className="flex flex-wrap items-center gap-2">
            <a
              ref={linkRef}
              onClick={(e) => {
                e.preventDefault();
                setNotice(tb.dragHint);
              }}
              className="inline-flex cursor-grab items-center gap-2 rounded-control bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
            >
              <Bookmark className="size-4" aria-hidden="true" />
              {tb.button}
            </a>
            <Button variant="ghost" size="sm" leftIcon={<Copy className="size-4" aria-hidden="true" />} onClick={copy}>
              {tb.copyCode}
            </Button>
          </div>
          <p className="text-xs text-muted" aria-live="polite">
            {notice ?? tb.privacy}
          </p>
        </div>
      </details>
    </Card>
  );
};

export default BookmarkletCard;
