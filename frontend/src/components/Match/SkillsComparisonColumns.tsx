import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Plus, BadgeCheck } from 'lucide-react';
import type { PartialMatch } from '../../types';
import { useLanguageStore } from '../../store';

export interface SkillsComparisonColumnsProps {
  matchedSkills: string[];
  partialSkills: PartialMatch[];
  missingSkills: string[];
  /** Skill ứng viên tự xác nhận (N1d) */
  claimedSkills?: string[];
  /** Hiện nút "Tôi có kỹ năng này" (chỉ chủ CV) */
  canClaim?: boolean;
  onToggleClaim?: (skill: string) => void;
}

export const SkillsComparisonColumns: React.FC<SkillsComparisonColumnsProps> = ({
  matchedSkills = [],
  partialSkills = [],
  missingSkills = [],
  claimedSkills = [],
  canClaim = false,
  onToggleClaim,
}) => {
  const { t } = useLanguageStore();
  const claimedSet = new Set(claimedSkills.map((s) => s.toLowerCase()));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* 1. Matched Skills (Green) */}
      <div className="bg-emerald-50/50 border border-emerald-200/70 rounded-2xl p-5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{t.screening.matchedRequirements}</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
            {matchedSkills.length}
          </span>
        </div>

        {matchedSkills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {matchedSkills.map((skill, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-xl bg-white text-emerald-700 border border-emerald-200 text-xs font-semibold shadow-2xs"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">{t.screening.noExactMatches}</p>
        )}
      </div>

      {/* 2. Partial Skills (Amber) */}
      <div className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between pb-2 border-b border-amber-100">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>{t.screening.partialMatches}</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
            {partialSkills.length}
          </span>
        </div>

        {partialSkills.length > 0 ? (
          <div className="space-y-2">
            {partialSkills.map((p, idx) => (
              <div
                key={idx}
                className="p-2 rounded-xl bg-white border border-amber-200 text-xs shadow-2xs flex items-center justify-between"
              >
                <span className="font-semibold text-amber-900">{p.jdSkill}</span>
                <span className="text-[10px] text-slate-500 font-medium bg-amber-50 px-2 py-0.5 rounded-md">
                  via {p.candidateSkill}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">{t.screening.noPartialMatches}</p>
        )}
      </div>

      {/* 3. Missing Skills (Rose) */}
      <div className="bg-rose-50/50 border border-rose-200/70 rounded-2xl p-5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between pb-2 border-b border-rose-100">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>{t.screening.missingRequirements}</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
            {missingSkills.length}
          </span>
        </div>

        {missingSkills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {missingSkills.map((skill, idx) => {
              const isClaimed = claimedSet.has(skill.toLowerCase());
              const showButton = canClaim && onToggleClaim;
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 pl-2.5 ${showButton ? 'pr-1' : 'pr-2.5'} py-1 rounded-xl bg-white border text-xs font-semibold shadow-2xs ${
                    isClaimed ? 'text-sky-700 border-sky-200' : 'text-rose-700 border-rose-200'
                  }`}
                >
                  {isClaimed && <BadgeCheck className="w-3 h-3" aria-label={t.whatIf.claimed} />}
                  {skill}
                  {showButton && (
                    <button
                      type="button"
                      onClick={() => onToggleClaim(skill)}
                      className={`ml-0.5 rounded-lg p-0.5 transition-colors ${
                        isClaimed ? 'hover:bg-sky-50' : 'hover:bg-rose-50'
                      }`}
                      title={isClaimed ? t.whatIf.unclaimAction : t.whatIf.claimAction}
                      aria-label={`${isClaimed ? t.whatIf.unclaimAction : t.whatIf.claimAction}: ${skill}`}
                    >
                      {isClaimed ? <XCircle className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">{t.screening.noMissingSkills}</p>
        )}

        {canClaim && missingSkills.length > 0 && (
          <p className="text-[11px] text-slate-400">{t.whatIf.claimHint}</p>
        )}
      </div>
    </div>
  );
};

export default SkillsComparisonColumns;
