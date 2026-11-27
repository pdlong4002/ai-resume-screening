import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, SquareKanban } from 'lucide-react';
import { screeningService } from '../../../services';
import { useLanguageStore } from '../../../store';
import { Button, Card, Select } from '../../../ui';

const COUNTS = [3, 5, 10];

/**
 * N30B: sau khi chấm xong, chỉ rõ bước tiếp: đưa N người điểm cao nhất vào bảng Tuyển dụng của tin (tự Shortlist),
 * hoặc mở bảng. Phiên ẩn danh phải bấm lần hai để xác nhận vì danh tính sẽ hiện trong bảng.
 */
export const ScreeningNextStepCard: React.FC<{ screeningId: number; jdId: number; blindMode: boolean }> = ({
  screeningId,
  jdId,
  blindMode,
}) => {
  const tn = useLanguageStore().t.screeningNextStep;
  const queryClient = useQueryClient();
  const [count, setCount] = useState(5);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const moveTop = async () => {
    if (blindMode && !confirming) {
      setConfirming(true);
      setMessage({ text: tn.blindWarning });
      return;
    }
    setBusy(true);
    setConfirming(false);
    try {
      const results = await screeningService.moveTopToPipeline(screeningId, count);
      const added = results.filter((r) => r.outcome === 'ADDED').length;
      const already = results.filter((r) => r.outcome === 'ALREADY_IN_PIPELINE').length;
      setMessage({ text: results.length === 0 ? tn.none : tn.done.replace('{added}', String(added)).replace('{already}', String(already)) });
      queryClient.invalidateQueries({ queryKey: ['screenings', screeningId] });
    } catch {
      setMessage({ text: tn.error, error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-sm font-bold text-ink">{tn.title}</h2>
        <p className="text-xs text-muted">{tn.description}</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Select
          label={tn.countLabel}
          value={String(count)}
          onChange={(e) => {
            setCount(Number(e.target.value));
            setConfirming(false);
          }}
          options={COUNTS.map((c) => ({ value: String(c), label: String(c) }))}
        />
        <Button loading={busy} leftIcon={<ArrowRight className="size-4" aria-hidden="true" />} onClick={moveTop}>
          {tn.moveTop.replace('{count}', String(count))}
        </Button>
        <Link
          to={`/pipeline?jd=${jdId}`}
          className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-brand-700 hover:underline"
        >
          <SquareKanban className="size-4" aria-hidden="true" />
          {tn.openBoard}
        </Link>
      </div>
      {message && (
        <p className={message.error ? 'text-sm text-danger-600' : 'text-sm text-ink-soft'} aria-live="polite">
          {message.text}
        </p>
      )}
    </Card>
  );
};

export default ScreeningNextStepCard;
