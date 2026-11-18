import React, { useEffect, useMemo, useState } from 'react';
import { FlaskConical, ArrowRight, Lightbulb, BadgeCheck, Plus, Undo2 } from 'lucide-react';
import { matchingService } from '../../services';
import type { SimulationResponse, SkillImpact } from '../../types';
import { useLanguageStore } from '../../store';
import { useDebounce } from '../../hooks';
import { AnimatedNumber } from './AnimatedNumber';
import { Badge, Button, Card, CardBody, CardHeader, Skeleton } from '../../ui';

export interface WhatIfSimulatorProps {
  matchId: number;
  /** Danh sách skill đã tự xác nhận (để đánh dấu trên từng dòng) */
  claimedSkills: string[];
  /** Cho phép xác nhận skill (chỉ chủ CV) */
  canClaim: boolean;
  onToggleClaim?: (skill: string) => void;
  /** Đổi giá trị này để tải lại danh sách (ví dụ sau khi claim) */
  refreshKey?: number;
}

/**
 * What-If Simulator (N1c): tick các skill còn thiếu để xem điểm đổi thế nào.
 * Mọi con số do ScoringEngine ở backend tính (POST /matches/{id}/simulate), không gọi AI.
 */
export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({
  matchId,
  claimedSkills,
  canClaim,
  onToggleClaim,
  refreshKey = 0,
}) => {
  const { t } = useLanguageStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<SimulationResponse | null>(null);
  const [impacts, setImpacts] = useState<SkillImpact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const debouncedSelected = useDebounce(selected, 250);

  // Danh sách skill + mức tăng điểm: tải khi mở trang và sau mỗi lần claim
  useEffect(() => {
    let cancelled = false;
    matchingService
      .simulate(matchId, [])
      .then((res) => {
        if (cancelled) return;
        setImpacts(res.skillImpacts);
        setResult(res);
        setError(null);
      })
      .catch((err: Error) => !cancelled && setError(err.message || t.whatIf.loadFailed));
    return () => {
      cancelled = true;
    };
  }, [matchId, refreshKey, t.whatIf.loadFailed]);

  // Điểm mô phỏng cho tổ hợp skill đang tick
  useEffect(() => {
    if (debouncedSelected.length === 0) return;
    let cancelled = false;
    matchingService
      .simulate(matchId, debouncedSelected)
      .then((res) => !cancelled && setResult(res))
      .catch((err: Error) => !cancelled && setError(err.message || t.whatIf.loadFailed));
    return () => {
      cancelled = true;
    };
  }, [matchId, debouncedSelected, t.whatIf.loadFailed]);

  const claimedSet = useMemo(
    () => new Set(claimedSkills.map((s) => s.toLowerCase())),
    [claimedSkills]
  );

  const toggle = (skill: string) =>
    setSelected((prev) => (prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]));

  if (error && !result) {
    return (
      <Card>
        <CardBody>
          <p role="alert" className="text-sm text-danger-700">{error}</p>
        </CardBody>
      </Card>
    );
  }
  if (!result) {
    return <Skeleton className="h-40" />;
  }

  const currentScore = result.currentScore;
  const simulatedScore = selected.length === 0 ? currentScore : result.simulatedScore;
  const delta = simulatedScore - currentScore;
  const topPick = impacts.find((i) => i.gain > 0 && !selected.includes(i.skill));

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <FlaskConical className="size-4 text-brand-700" aria-hidden="true" />
            {t.whatIf.title}
          </span>
        }
        description={t.whatIf.subtitle}
        actions={
          // Điểm hiện tại → điểm mô phỏng
          <div className="flex items-center gap-3" aria-live="polite">
            <div className="text-center">
              <p className="text-xs font-semibold text-muted">{t.whatIf.currentScore}</p>
              <p className="text-2xl font-extrabold tabular-nums text-ink-soft">{currentScore}</p>
            </div>
            <ArrowRight className="size-4 text-muted" aria-hidden="true" />
            <div className="text-center">
              <p className="text-xs font-semibold text-muted">{t.whatIf.simulatedScore}</p>
              <p className="text-2xl font-extrabold text-brand-700">
                <AnimatedNumber value={simulatedScore} />
              </p>
            </div>
            <Badge tone={delta > 0 ? 'success' : 'neutral'} className="tabular-nums">
              {delta > 0 ? `+${delta}` : '±0'}
            </Badge>
          </div>
        }
      />
      <CardBody className="flex flex-col gap-4">
        {impacts.length === 0 ? (
          <p className="text-sm text-muted">{t.whatIf.noGaps}</p>
        ) : (
          <>
            {topPick && (
              <p className="flex items-center gap-2 rounded-control bg-warning-50 px-3 py-2 text-sm text-warning-700">
                <Lightbulb className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {t.whatIf.learnFirst}: <strong>{topPick.skill}</strong> (+{topPick.gain} {t.whatIf.points})
                </span>
              </p>
            )}

            <ul className="divide-y divide-line">
              {impacts.map((item) => {
                const isSelected = selected.includes(item.skill);
                const isClaimed = claimedSet.has(item.skill.toLowerCase());
                const action = isClaimed ? t.whatIf.unclaimAction : t.whatIf.claimAction;
                return (
                  <li key={item.skill} className="flex flex-wrap items-center gap-3 py-2.5">
                    <label className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-4 cursor-pointer accent-brand-700"
                        checked={isSelected}
                        onChange={() => toggle(item.skill)}
                      />
                      <span className="truncate text-sm font-semibold text-ink">{item.skill}</span>
                      <Badge tone={item.requirement === 'REQUIRED' ? 'danger' : 'neutral'}>
                        {item.requirement === 'REQUIRED' ? t.whatIf.required : t.whatIf.preferred}
                      </Badge>
                      {item.currentStatus === 'PARTIAL' && <Badge tone="warning">{t.whatIf.partial}</Badge>}
                      {isClaimed && (
                        <Badge tone="info">
                          <BadgeCheck className="size-3.5" aria-hidden="true" /> {t.whatIf.claimed}
                        </Badge>
                      )}
                    </label>

                    <span className="w-16 text-right text-sm font-bold tabular-nums text-brand-700">
                      +{item.gain} {t.whatIf.points}
                    </span>

                    {canClaim && onToggleClaim && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onToggleClaim(item.skill)}
                        aria-label={`${action}: ${item.skill}`}
                        title={action}
                        leftIcon={isClaimed ? <Undo2 className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                      >
                        <span className="hidden sm:inline">{action}</span>
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </CardBody>
    </Card>
  );
};

export default WhatIfSimulator;
