import React, { useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  FolderGit2,
  List,
  Plus,
  Quote,
  X,
  XCircle,
} from 'lucide-react';
import type { EvidenceStrength, PartialMatch, SkillEvidenceView } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, cn, type BadgeTone } from '../../ui';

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

/** Biểu tượng + màu cho từng mức độ mạnh của bằng chứng (chỉ để hiển thị, không ảnh hưởng điểm). */
const STRENGTH_STYLE: Record<EvidenceStrength, { icon: React.ElementType; color: string }> = {
  WORK: { icon: Briefcase, color: 'text-brand-700' },
  PROJECT: { icon: FolderGit2, color: 'text-info-700' },
  LISTED: { icon: List, color: 'text-muted' },
};

const chipBase = 'inline-flex items-center gap-1 rounded-chip border bg-surface px-2.5 py-1 text-sm font-semibold';

function Column({ icon, title, count, tone, children, footer }: {
  icon: React.ReactNode;
  title: string;
  count: number;
  tone: BadgeTone;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card">
      <header className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          <span aria-hidden="true">{icon}</span>
          {title}
        </h3>
        <Badge tone={tone} className="tabular-nums">
          {count}
        </Badge>
      </header>
      {children}
      {footer}
    </section>
  );
}

function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

/** Ba cột skill khớp / khớp một phần / còn thiếu, kèm bằng chứng từ CV cho skill đang chọn (U6d). */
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

  const strengthIcon = (skill: string) => {
    const ev = skillEvidence?.[skill];
    if (!ev) return null;
    const { icon: Icon, color } = STRENGTH_STYLE[ev.strength];
    return <Icon className={cn('size-3.5 shrink-0', color)} aria-hidden="true" />;
  };

  const openEvidence = openSkill ? skillEvidence?.[openSkill] : undefined;
  const toggle = (skill: string) => setOpenSkill(openSkill === skill ? null : skill);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Column
          icon={<CheckCircle2 className="size-4 text-brand-700" />}
          title={t.screening.matchedRequirements}
          count={matchedSkills.length}
          tone="success"
        >
          {matchedSkills.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {matchedSkills.map((skill, idx) => {
                const ev = skillEvidence?.[skill];
                return (
                  <li key={`${skill}-${idx}`}>
                    {ev ? (
                      <button
                        type="button"
                        onClick={() => toggle(skill)}
                        aria-pressed={openSkill === skill}
                        title={strengthLabel(ev.strength)}
                        className={cn(
                          chipBase,
                          'cursor-pointer text-brand-800 transition-colors',
                          openSkill === skill ? 'border-brand-600 bg-brand-100' : 'border-brand-300 hover:bg-brand-50',
                        )}
                      >
                        {strengthIcon(skill)}
                        {skill}
                        <span className="sr-only">· {strengthLabel(ev.strength)}</span>
                      </button>
                    ) : (
                      <span className={cn(chipBase, 'border-brand-300 text-brand-800')}>{skill}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyText>{t.screening.noExactMatches}</EmptyText>
          )}
        </Column>

        <Column
          icon={<AlertTriangle className="size-4 text-warning-700" />}
          title={t.screening.partialMatches}
          count={partialSkills.length}
          tone="warning"
        >
          {partialSkills.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {partialSkills.map((p, idx) => (
                <li
                  key={`${p.jd}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface-muted px-3 py-2 text-sm"
                >
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    {strengthIcon(p.jd)}
                    {p.jd}
                  </span>
                  <span className="text-xs text-muted">
                    {t.evidence.via} <span className="font-semibold text-ink-soft">{p.candidateHas}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyText>{t.screening.noPartialMatches}</EmptyText>
          )}
        </Column>

        <Column
          icon={<XCircle className="size-4 text-danger-700" />}
          title={t.screening.missingRequirements}
          count={missingSkills.length}
          tone="danger"
          footer={canClaim && missingSkills.length > 0 ? <p className="text-xs text-muted">{t.whatIf.claimHint}</p> : undefined}
        >
          {missingSkills.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {missingSkills.map((skill, idx) => {
                const isClaimed = claimedSet.has(skill.toLowerCase());
                const showButton = canClaim && onToggleClaim;
                const action = isClaimed ? t.whatIf.unclaimAction : t.whatIf.claimAction;
                return (
                  <li
                    key={`${skill}-${idx}`}
                    className={cn(
                      chipBase,
                      showButton && 'pr-1',
                      isClaimed ? 'border-info-700/30 bg-info-50 text-info-700' : 'border-danger-600/30 text-danger-700',
                    )}
                  >
                    {isClaimed && <BadgeCheck className="size-3.5" aria-hidden="true" />}
                    {skill}
                    {isClaimed && <span className="sr-only">· {t.whatIf.claimed}</span>}
                    {showButton && (
                      <button
                        type="button"
                        onClick={() => onToggleClaim(skill)}
                        className={cn(
                          'ml-0.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-chip transition-colors',
                          isClaimed ? 'hover:bg-info-700/10' : 'hover:bg-danger-50',
                        )}
                        title={action}
                        aria-label={`${action}: ${skill}`}
                      >
                        {isClaimed ? <X className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyText>{t.screening.noMissingSkills}</EmptyText>
          )}
        </Column>
      </div>

      {/* N9: bằng chứng từ CV cho skill đang chọn */}
      {hasEvidence && (
        <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Quote className="size-4 text-brand-700" aria-hidden="true" />
              {t.evidence.title}
              {openSkill && <span className="text-brand-700">: {openSkill}</span>}
            </h3>
            <ul className="flex flex-wrap items-center gap-3 text-xs text-muted">
              {(['WORK', 'PROJECT', 'LISTED'] as EvidenceStrength[]).map((st) => {
                const { icon: Icon, color } = STRENGTH_STYLE[st];
                return (
                  <li key={st} className="inline-flex items-center gap-1">
                    <Icon className={cn('size-3.5', color)} aria-hidden="true" /> {strengthLabel(st)}
                  </li>
                );
              })}
            </ul>
          </div>
          {openEvidence ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-ink-soft">
                {strengthLabel(openEvidence.strength)}
                {openEvidence.via ? ` (${t.evidence.via} ${openEvidence.via})` : ''}
              </p>
              {openEvidence.quotes && openEvidence.quotes.length > 0 ? (
                openEvidence.quotes.map((quote, i) => (
                  <blockquote key={i} className="border-l-2 border-brand-400 bg-brand-50 py-1.5 pl-3 pr-2 text-sm italic text-ink-soft">
                    {quote}
                  </blockquote>
                ))
              ) : (
                <EmptyText>{t.evidence.noQuote}</EmptyText>
              )}
            </div>
          ) : (
            <EmptyText>{t.evidence.hint}</EmptyText>
          )}
        </section>
      )}
    </div>
  );
};

export default SkillsComparisonColumns;
