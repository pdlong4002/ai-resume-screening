import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Plus, BadgeCheck, Briefcase, FolderGit2, List, Quote } from 'lucide-react';
import type { EvidenceStrength, PartialMatch, SkillEvidenceView } from '../../types';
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
  /** Bằng chứng từ CV cho từng skill khớp (N9). Không có thì không hiện phần bằng chứng. */
  skillEvidence?: Record<string, SkillEvidenceView>;
}

/** Biểu tượng + màu cho từng mức độ mạnh của bằng chứng. */
const STRENGTH_STYLE: Record<EvidenceStrength, { icon: React.ElementType; dot: string }> = {
  WORK: { icon: Briefcase, dot: 'text-emerald-700' },
  PROJECT: { icon: FolderGit2, dot: 'text-sky-600' },
  LISTED: { icon: List, dot: 'text-slate-400' },
};

export const SkillsComparisonColumns: React.FC<SkillsComparisonColumnsProps> = ({
  matchedSkills = [],
  partialSkills = [],
  missingSkills = [],
  claimedSkills = [],
  canClaim = false,
  onToggleClaim,
  skillEvidence,
}) => {
  const { t } = useLanguageStore();
  const claimedSet = new Set(claimedSkills.map((s) => s.toLowerCase()));
  const [openSkill, setOpenSkill] = useState<string | null>(null);
  const hasEvidence = skillEvidence != null && Object.keys(skillEvidence).length > 0;

  const strengthLabel = (strength: EvidenceStrength) =>
    strength === 'WORK' ? t.evidence.work : strength === 'PROJECT' ? t.evidence.project : t.evidence.listed;

  const renderStrengthIcon = (skill: string) => {
    const ev = skillEvidence?.[skill];
    if (!ev) return null;
    const { icon: Icon, dot } = STRENGTH_STYLE[ev.strength];
    return <Icon className={`w-3 h-3 ${dot}`} aria-label={strengthLabel(ev.strength)} />;
  };

  const openEvidence = openSkill ? skillEvidence?.[openSkill] : undefined;

  return (
    <div className="space-y-3">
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
              {matchedSkills.map((skill, idx) =>
                skillEvidence?.[skill] ? (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setOpenSkill(openSkill === skill ? null : skill)}
                    aria-expanded={openSkill === skill}
                    title={strengthLabel(skillEvidence[skill].strength)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white text-emerald-700 border text-xs font-semibold shadow-2xs transition-colors ${
                      openSkill === skill ? 'border-emerald-500 ring-1 ring-emerald-300' : 'border-emerald-200 hover:border-emerald-400'
                    }`}
                  >
                    {renderStrengthIcon(skill)}
                    {skill}
                  </button>
                ) : (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-xl bg-white text-emerald-700 border border-emerald-200 text-xs font-semibold shadow-2xs"
                  >
                    {skill}
                  </span>
                )
              )}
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
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-900">
                    {renderStrengthIcon(p.jd)}
                    {p.jd}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium bg-amber-50 px-2 py-0.5 rounded-md">
                    via {p.candidateHas}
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

      {/* N9: bằng chứng từ CV cho skill đang chọn */}
      {hasEvidence && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Quote className="w-3.5 h-3.5 text-slate-500" />
              {t.evidence.title}
              {openSkill && <span className="text-emerald-700">: {openSkill}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              {(['WORK', 'PROJECT', 'LISTED'] as EvidenceStrength[]).map((st) => {
                const { icon: Icon, dot } = STRENGTH_STYLE[st];
                return (
                  <span key={st} className="inline-flex items-center gap-1">
                    <Icon className={`w-3 h-3 ${dot}`} /> {strengthLabel(st)}
                  </span>
                );
              })}
            </div>
          </div>
          {openEvidence ? (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600">
                {strengthLabel(openEvidence.strength)}
                {openEvidence.via ? ` (${t.evidence.via} ${openEvidence.via})` : ''}
              </p>
              {openEvidence.quotes && openEvidence.quotes.length > 0 ? (
                openEvidence.quotes.map((quote, i) => (
                  <blockquote
                    key={i}
                    className="border-l-2 border-emerald-300 bg-emerald-50/40 pl-3 py-1 text-xs text-slate-700 italic"
                  >
                    {quote}
                  </blockquote>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic">{t.evidence.noQuote}</p>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">{t.evidence.hint}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default SkillsComparisonColumns;
