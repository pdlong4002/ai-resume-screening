import React, { useEffect, useState } from 'react';
import { jdService } from '../../services';
import type { JdResponse, JobClosePreview } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Modal, Skeleton } from '../../ui';

/**
 * N32: đóng tin đúng cách. Hiện số người còn trong quy trình / offer đang chờ; mặc định loại hết người còn lại (báo ứng viên,
 * rút offer) rồi đóng. Lỗi hiện tại chỗ (dialog).
 */
export const CloseJobDialog: React.FC<{ jd: JdResponse | null; onClose: () => void; onClosed: (jd: JdResponse) => void }> = ({
  jd,
  onClose,
  onClosed,
}) => (jd ? <CloseJobForm key={jd.id} jd={jd} onClose={onClose} onClosed={onClosed} /> : null);

const CloseJobForm: React.FC<{ jd: JdResponse; onClose: () => void; onClosed: (jd: JdResponse) => void }> = ({ jd, onClose, onClosed }) => {
  const tc = useLanguageStore().t.closeJob;
  const [preview, setPreview] = useState<JobClosePreview | null>(null);
  const [rejectRemaining, setRejectRemaining] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    jdService
      .getClosePreview(jd.id)
      .then((p) => alive && setPreview(p))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [jd.id]);

  const confirm = async () => {
    setBusy(true);
    setError(false);
    try {
      const closed = await jdService.closeJob(jd.id, rejectRemaining);
      // Đóng hộp thoại trước rồi mới báo (toast khi dialog còn mở sẽ nằm dưới nền mờ)
      onClose();
      onClosed(closed);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const hasActive = (preview?.activeCandidates ?? 0) > 0;
  return (
    <Modal
      open
      onClose={onClose}
      title={`${tc.title}: ${jd.title}`}
      description={tc.description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {tc.cancel}
          </Button>
          <Button variant="danger" loading={busy} disabled={!preview && !error} onClick={confirm}>
            {tc.confirm}
          </Button>
        </>
      }
    >
      {!preview && !error ? (
        <div role="status" aria-label={tc.loading}>
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        preview && (
          <div className="flex flex-col gap-3 text-sm">
            <p className="font-semibold text-ink">
              {tc.summary
                .replace('{active}', String(preview.activeCandidates))
                .replace('{offers}', String(preview.pendingOffers))
                .replace('{interviews}', String(preview.upcomingInterviews))
                .replace('{hired}', String(preview.hired))}
            </p>
            {hasActive && (
              <label className="inline-flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-brand-700"
                  checked={rejectRemaining}
                  onChange={(e) => setRejectRemaining(e.target.checked)}
                />
                <span>
                  <span className="font-semibold text-ink">{tc.rejectRemaining}</span>
                  <span className="block text-xs text-muted">{rejectRemaining ? tc.rejectHint : tc.keepHint}</span>
                </span>
              </label>
            )}
          </div>
        )
      )}
      {error && <p className="mt-2 text-sm text-danger-600">{tc.error}</p>}
    </Modal>
  );
};

export default CloseJobDialog;
