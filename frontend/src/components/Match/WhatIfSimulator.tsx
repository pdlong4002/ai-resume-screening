import React, { useEffect, useMemo, useState } from 'react';
import { FlaskConical, ArrowRight, Lightbulb, BadgeCheck, Plus, Undo2 } from 'lucide-react';
import { matchingService } from '../../services';
import type { SimulationResponse, SkillImpact } from '../../types';
import { useLanguageStore } from '../../store';
import { useDebounce } from '../../hooks';
import { AnimatedNumber } from './AnimatedNumber';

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
    return <p className="text-xs text-rose-600">{error}</p>;
  }
  if (!result) {
    return <div className="h-40 rounded-3xl bg-emerald-50/60 animate-pulse" />;
  }

  const currentScore = result.currentScore;
  const simulatedScore = selected.length === 0 ? currentScore : result.simulatedScore;
  const delta = simulatedScore - currentScore;
  const topPick = impacts.find((i) => i.gain > 0 && !selected.includes(i.skill));

  return (
    <div className="bg-white rounded-3xl border border-emerald-100/80 p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">{t.whatIf.title}</h3>
            <p className="text-xs text-slate-500 max-w-md">{t.whatIf.subtitle}</p>
          </div>
        </div>

        {/* Điểm hiện tại → điểm mô phỏng */}
        <div className="flex items-center gap-3 self-start sm:self-auto" aria-live="polite">
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{t.whatIf.currentScore}</div>
            <div className="text-2xl font-extrabold text-slate-700">{currentScore}</div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-300" />
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{t.whatIf.simulatedScore}</div>
            <div className="text-2xl font-extrabold text-emerald-700">
              <AnimatedNumber value={simulatedScore} />
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
              delta > 0
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-400 border-slate-200'
            }`}
          >
            {delta > 0 ? `+${delta}` : '±0'}
          </span>
        </div>
      </div>

      {impacts.length === 0 ? (
        <p className="text-xs text-slate-500 italic">{t.whatIf.noGaps}</p>
      ) : (
        <>
          {topPick && (
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200/70 rounded-xl px-3 py-2">
              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t.whatIf.learnFirst}: <strong>{topPick.skill}</strong> (+{topPick.gain} {t.whatIf.points})
              </span>
            </div>
          )}

          <ul className="divide-y divide-slate-100">
            {impacts.map((item) => {
              const isSelected = selected.includes(item.skill);
              const isClaimed = claimedSet.has(item.skill.toLowerCase());
              return (
                <li key={item.skill} className="flex items-center gap-3 py-2.5">
                  <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-emerald-600"
                      checked={isSelected}
                      onChange={() => toggle(item.skill)}
                    />
                    <span className="text-sm font-semibold text-slate-800 truncate">{item.skill}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                        item.requirement === 'REQUIRED' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.requirement === 'REQUIRED' ? t.whatIf.required : t.whatIf.preferred}
                    </span>
                    {item.currentStatus === 'PARTIAL' && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700">
                        {t.whatIf.partial}
                      </span>
                    )}
                    {isClaimed && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-sky-50 text-sky-700">
                        <BadgeCheck className="w-3 h-3" /> {t.whatIf.claimed}
                      </span>
                    )}
                  </label>

                  <span className="text-xs font-bold text-emerald-700 tabular-nums w-14 text-right">
                    +{item.gain} {t.whatIf.points}
                  </span>

                  {canClaim && onToggleClaim && (
                    <button
                      type="button"
                      onClick={() => onToggleClaim(item.skill)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg border border-slate-200 text-slate-600 hover:border-emerald-300 hover:text-emerald-700 transition-colors"
                      title={isClaimed ? t.whatIf.unclaimAction : t.whatIf.claimAction}
                    >
                      {isClaimed ? <Undo2 className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span className="hidden sm:inline">{isClaimed ? t.whatIf.unclaimAction : t.whatIf.claimAction}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};

export default WhatIfSimulator;
