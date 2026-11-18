import { useCallback, useEffect, useState } from 'react';
import { resumeService } from '../../services';

/** Kết quả tải gắn với id CV: id khác id đang xem nghĩa là vẫn đang tải. */
type Loaded = { id: number; url: string | null; failed: boolean };

/**
 * Tải file CV về dạng blob URL để nhúng vào iframe (U6b). Thu hồi URL khi đóng hoặc đổi CV.
 * Không tải được thì vẫn còn đường dẫn trực tiếp (có token) để mở tab mới / tải xuống.
 */
export function useResumeFile(resumeId: number) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    resumeService
      .getResumeBlobUrl(resumeId)
      .then((url) => {
        if (!active) {
          window.URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setLoaded({ id: resumeId, url, failed: false });
      })
      .catch(() => {
        if (active) setLoaded({ id: resumeId, url: null, failed: true });
      });

    return () => {
      active = false;
      if (createdUrl) window.URL.revokeObjectURL(createdUrl);
    };
  }, [resumeId]);

  const current = loaded?.id === resumeId ? loaded : null;
  const state = { url: current?.url ?? null, loading: current === null, failed: current?.failed ?? false };
  const directUrl = resumeService.getResumeFileUrl(resumeId);

  const openInNewTab = useCallback(() => {
    window.open(directUrl, '_blank', 'noopener,noreferrer');
  }, [directUrl]);

  const download = useCallback(
    (filename: string) => {
      if (!state.url) {
        openInNewTab();
        return;
      }
      const a = document.createElement('a');
      a.href = state.url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    [state.url, openInNewTab],
  );

  return { ...state, openInNewTab, download };
}

export type ResumeFile = ReturnType<typeof useResumeFile>;
