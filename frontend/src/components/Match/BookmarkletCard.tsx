import React, { useEffect, useRef, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { useLanguageStore } from '../../store';
import { buildBookmarklet } from '../../utils';
import { Card, CardBody, CardHeader } from '../../ui';

/**
 * N12: nút bookmarklet để kéo lên thanh dấu trang. React 19 chặn href "javascript:" trong JSX, nên gắn href qua ref.
 * Bấm ngay trong Screenly thì không chạy (chỉ nhắc cách kéo).
 */
export const BookmarkletCard: React.FC = () => {
  const tb = useLanguageStore().t.bookmarklet;
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    linkRef.current?.setAttribute('href', buildBookmarklet(window.location.origin));
  }, []);

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Bookmark className="size-4 text-brand-700" aria-hidden="true" />
            {tb.title}
          </span>
        }
        description={tb.description}
      />
      <CardBody className="flex flex-col items-start gap-2">
        <a
          ref={linkRef}
          onClick={(e) => {
            e.preventDefault();
            setShowHint(true);
          }}
          className="inline-flex cursor-grab items-center gap-2 rounded-control bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
        >
          <Bookmark className="size-4" aria-hidden="true" />
          {tb.button}
        </a>
        <p className="text-xs text-muted" aria-live="polite">
          {showHint ? tb.dragHint : tb.privacy}
        </p>
      </CardBody>
    </Card>
  );
};

export default BookmarkletCard;
