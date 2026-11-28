import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Filter, Target } from 'lucide-react';
import { jdService, screeningService } from '../../services';
import type { JdResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Card, Input } from '../../ui';
import { CloseJobDialog } from '../JD';

/**
 * N34 + N30C: trên trang Tuyển dụng của một tin: tiến độ "Đã tuyển x/N" (đặt / sửa số cần tuyển; đủ thì gợi ý đóng tin)
 * và các đợt lọc hồ sơ của tin (mở từng đợt, hoặc lọc CV mới cho tin này).
 */
export const JobHiringPanel: React.FC<{ jd: JdResponse; hired: number; closed: boolean }> = ({ jd, hired, closed }) => {
  const { t } = useLanguageStore();
  const th = t.hiringProgress;
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(jd.headcount ? String(jd.headcount) : '');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState<JdResponse | null>(null);
  const batches = useQuery({
    queryKey: ['screenings', 'mine', 'forJob', jd.id],
    queryFn: async () => (await screeningService.getMyScreenings(1, 100)).items.filter((s) => s.jdId === jd.id),
  });

  const save = async (count: number | null) => {
    if (count != null && (!Number.isInteger(count) || count < 1 || count > 999)) {
      setError(true);
      return;
    }
    setBusy(true);
    setError(false);
    try {
      await jdService.updateHeadcount(jd.id, count);
      queryClient.invalidateQueries({ queryKey: ['jds', 'mine'] });
      setEditing(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const headcount = jd.headcount ?? null;
  const filled = headcount != null && hired >= headcount && !closed;
  const list = batches.data ?? [];

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
          <Target className="size-4 text-brand-700" aria-hidden="true" />
          {headcount != null
            ? th.hired.replace('{hired}', String(hired)).replace('{headcount}', String(headcount))
            : th.hiredNoTarget.replace('{hired}', String(hired))}
        </span>
        {!editing && !closed && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            {headcount != null ? th.editTarget : th.setTarget}
          </Button>
        )}
        {editing && (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              save(value.trim() === '' ? null : Number(value));
            }}
          >
            <Input
              type="number"
              min={1}
              max={999}
              label={th.targetLabel}
              containerClassName="w-40"
              value={value}
              error={error ? th.error : undefined}
              onChange={(e) => setValue(e.target.value)}
            />
            <Button type="submit" size="sm" loading={busy}>
              {th.save}
            </Button>
            {headcount != null && (
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => save(null)}>
                {th.clear}
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
              {th.cancel}
            </Button>
          </form>
        )}
      </div>

      {filled && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-control bg-brand-50 px-3 py-2 text-sm text-ink">
          <span>{th.filled.replace('{hired}', String(hired)).replace('{headcount}', String(headcount))}</span>
          <Button size="sm" variant="secondary" onClick={() => setClosing(jd)}>
            {th.closeNow}
          </Button>
        </div>
      )}

      <details>
        <summary className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-ink">
          <Filter className="size-4 text-brand-700" aria-hidden="true" />
          {th.screeningsTitle.replace('{count}', String(list.length))}
        </summary>
        <div className="mt-2 flex flex-col gap-2">
          {list.length === 0 ? (
            <p className="text-sm text-muted">{th.screeningsEmpty}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {list.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <Link to={`/screenings/${s.id}`} className="font-semibold text-brand-700 hover:underline">
                    {s.name}
                  </Link>
                  <span className="text-xs text-muted">
                    {th.screeningLine.replace('{total}', String(s.totalResumes)).replace('{shortlisted}', String(s.shortlistedCount))}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {!closed && (
            <Link to={`/screenings/new?jdId=${jd.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
              {th.newScreening}
            </Link>
          )}
        </div>
      </details>

      <CloseJobDialog
        jd={closing}
        onClose={() => setClosing(null)}
        onClosed={() => {
          queryClient.invalidateQueries({ queryKey: ['jds', 'mine'] });
          queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
        }}
      />
    </Card>
  );
};

export default JobHiringPanel;
