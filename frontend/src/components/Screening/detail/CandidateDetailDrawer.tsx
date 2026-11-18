import React, { useState } from 'react';
import { Check, Copy, Maximize2, Save } from 'lucide-react';
import type { ScreeningDecision, ScreeningItemResponse } from '../../../types';
import { AiExplanationCard, ScoreBreakdownBars, ScoreCircle, SkillsComparisonColumns } from '../../Match';
import {
  ResumeEducationList,
  ResumeExperienceList,
  ResumeProjectList,
  ResumeSkillGroups,
  ResumeStats,
} from '../../Resume';
import { useLanguageStore } from '../../../store';
import { Avatar, Badge, Button, Card, CardBody, CardHeader, cn, Drawer, TabPanel, Tabs, Textarea, type BadgeTone } from '../../../ui';
import { avatarSrc } from '../../../utils';

export type CandidateDrawerTab = 'match' | 'cv';
export type CandidateCvSubTab = 'experience' | 'projects' | 'education' | 'skills' | 'raw';

export interface CandidateDetailDrawerProps {
  selectedCandidate: ScreeningItemResponse;
  setSelectedCandidate: React.Dispatch<React.SetStateAction<ScreeningItemResponse | null>>;
  drawerTab: CandidateDrawerTab;
  setDrawerTab: React.Dispatch<React.SetStateAction<CandidateDrawerTab>>;
  cvSubTab: CandidateCvSubTab;
  setCvSubTab: React.Dispatch<React.SetStateAction<CandidateCvSubTab>>;
  candidateNote: string;
  setCandidateNote: React.Dispatch<React.SetStateAction<string>>;
  isSavingNote: boolean;
  /** Trả về true khi lưu được; kết quả hiện ngay trong ngăn kéo (không toast khi hộp thoại đang mở). */
  handleSaveNote: () => Promise<boolean>;
  handleUpdateDecision: (candidateId: number, newDecision: ScreeningDecision) => Promise<boolean>;
  setIsResumeModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const DECISION_TONE: Record<ScreeningDecision, BadgeTone> = {
  SHORTLISTED: 'success',
  REJECTED: 'danger',
  PENDING: 'neutral',
};

/**
 * Ngăn kéo chi tiết ứng viên (G47, U6j): tab CV và tab phân tích match, quyết định, ghi chú của recruiter.
 * Khi ẩn danh (N11) ẩn nút xem file CV gốc.
 */
export const CandidateDetailDrawer: React.FC<CandidateDetailDrawerProps> = ({
  selectedCandidate: c,
  setSelectedCandidate,
  drawerTab,
  setDrawerTab,
  cvSubTab,
  setCvSubTab,
  candidateNote,
  setCandidateNote,
  isSavingNote,
  handleSaveNote,
  handleUpdateDecision,
  setIsResumeModalOpen,
}) => {
  const { t } = useLanguageStore();
  const data = c.parsedData;
  const decision = c.decision ?? 'PENDING';
  const [noteStatus, setNoteStatus] = useState<'idle' | 'saved' | 'failed'>('idle');
  const [decisionError, setDecisionError] = useState(false);
  const [copied, setCopied] = useState(false);

  const name = c.blinded ? t.blindMode.candidateAlias.replace('{id}', String(c.id)) : c.candidateName || c.originalFilename;
  const decisionLabel =
    decision === 'SHORTLISTED'
      ? t.screeningDetail.shortlistedStatus
      : decision === 'REJECTED'
        ? t.screeningDetail.rejectedStatus
        : t.screeningDetail.pendingStatus;

  const decide = async (next: ScreeningDecision) => {
    setDecisionError(false);
    const ok = await handleUpdateDecision(c.id, next);
    if (!ok) setDecisionError(true);
  };

  const saveNote = async () => {
    setNoteStatus('idle');
    setNoteStatus((await handleSaveNote()) ? 'saved' : 'failed');
  };

  const copyRaw = async () => {
    if (!c.rawText) return;
    try {
      await navigator.clipboard.writeText(c.rawText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const decisions: { id: ScreeningDecision; label: string; active: string }[] = [
    { id: 'SHORTLISTED', label: t.screening.shortlistBtn, active: 'bg-brand-700 text-white' },
    { id: 'REJECTED', label: t.screening.rejectBtn, active: 'bg-danger-600 text-white' },
    { id: 'PENDING', label: t.screening.resetBtn, active: 'bg-ink-soft text-white' },
  ];

  return (
    <Drawer
      open
      onClose={() => setSelectedCandidate(null)}
      size="xl"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <Avatar name={c.blinded ? undefined : c.candidateName} src={avatarSrc(c.candidateAvatarUrl)} />
          <span className="truncate">{name}</span>
          <Badge tone={DECISION_TONE[decision]}>{decisionLabel}</Badge>
          {c.score != null && (
            <Badge tone="brand" className="tabular-nums">
              {c.score}/100
            </Badge>
          )}
        </span>
      }
      description={c.blinded ? t.blindMode.hiddenInfo : `${c.candidateEmail || t.common.notSpecified} · ${c.originalFilename}`}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs<CandidateDrawerTab>
            items={[
              { id: 'cv', label: t.screening.cvContent },
              { id: 'match', label: t.screening.aiMatchAnalysis },
            ]}
            value={drawerTab}
            onChange={setDrawerTab}
            ariaLabel={t.candidateDrawer.sections}
            idPrefix="candidate-drawer"
          />
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={t.screening.decision} className="inline-flex gap-1 rounded-control bg-brand-100 p-0.5">
              {decisions.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={decision === d.id}
                  onClick={() => decide(d.id)}
                  className={cn(
                    'h-8 cursor-pointer rounded-chip px-3 text-sm font-bold transition-colors',
                    decision === d.id ? d.active : 'text-ink-soft hover:bg-surface',
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {/* N11: modal toàn màn hình hiện file CV gốc, nên ẩn khi đang ẩn danh */}
            {!c.blinded && (
              <Button variant="secondary" size="sm" leftIcon={<Maximize2 className="size-4" aria-hidden="true" />} onClick={() => setIsResumeModalOpen(true)}>
                {t.common.fullscreen}
              </Button>
            )}
          </div>
        </div>
        {decisionError && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {t.screeningDetailPage.decisionFailed}
          </p>
        )}

        <TabPanel tab={drawerTab} idPrefix="candidate-drawer" className="flex flex-col gap-5">
          {drawerTab === 'cv' ? (
            <>
              <ResumeStats data={data} />
              <Tabs<CandidateCvSubTab>
                items={[
                  { id: 'experience', label: t.screening.experienceTab, count: data?.experience?.length ?? 0 },
                  { id: 'projects', label: t.screening.projectsTab, count: data?.projects?.length ?? 0 },
                  { id: 'skills', label: t.screening.skillsTab },
                  { id: 'education', label: t.screening.educationTab, count: data?.education?.length ?? 0 },
                  { id: 'raw', label: t.screening.rawTextTab },
                ]}
                value={cvSubTab}
                onChange={setCvSubTab}
                ariaLabel={t.screening.cvContent}
                idPrefix="candidate-cv"
              />
              <TabPanel tab={cvSubTab} idPrefix="candidate-cv">
                {cvSubTab === 'experience' && <ResumeExperienceList items={data?.experience} />}
                {cvSubTab === 'projects' && <ResumeProjectList items={data?.projects} />}
                {cvSubTab === 'skills' && <ResumeSkillGroups skills={data?.skills} />}
                {cvSubTab === 'education' && <ResumeEducationList items={data?.education} />}
                {cvSubTab === 'raw' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!c.rawText}
                        leftIcon={copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                        onClick={copyRaw}
                      >
                        {copied ? t.common.copied : t.common.copyText}
                      </Button>
                    </div>
                    <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-control border border-line bg-surface-muted p-3 font-mono text-xs leading-relaxed text-ink-soft">
                      {c.rawText || t.screening.noRawText}
                    </pre>
                  </div>
                )}
              </TabPanel>
            </>
          ) : (
            <>
              <Card>
                <CardHeader title={t.screening.scoreBreakdown} description={t.screening.scoreBreakdownDesc} />
                <CardBody className="flex flex-col items-center gap-6 sm:flex-row">
                  <ScoreCircle score={c.score || 0} size={120} strokeWidth={8} />
                  <div className="w-full flex-1">
                    <ScoreBreakdownBars breakdown={c.breakdown?.scoreBreakdown} weightsUsed={c.breakdown?.weightsUsed} />
                  </div>
                </CardBody>
              </Card>
              <section className="flex flex-col gap-3" aria-labelledby="drawer-skills-title">
                <h3 id="drawer-skills-title" className="text-sm font-bold text-ink">
                  {t.screening.skillsAlignment}
                </h3>
                <SkillsComparisonColumns
                  matchedSkills={c.matchedSkills || []}
                  partialSkills={c.partialSkills || []}
                  missingSkills={c.missingSkills || []}
                  skillEvidence={c.breakdown?.evidence}
                />
              </section>
              {c.summary && <AiExplanationCard explanation={{ summary: c.summary, suggestions: [] }} />}
            </>
          )}
        </TabPanel>

        {/* Ghi chú của recruiter, luôn hiện ở cuối */}
        <Card className="bg-surface-muted">
          <CardBody className="flex flex-col gap-3">
            <Textarea
              label={t.screening.evaluationNotes}
              rows={3}
              placeholder={t.screening.notePlaceholder}
              value={candidateNote}
              onChange={(e) => {
                setCandidateNote(e.target.value);
                setNoteStatus('idle');
              }}
            />
            <div className="flex flex-wrap items-center justify-end gap-3">
              <span role="status" className={cn('text-sm', noteStatus === 'failed' ? 'text-danger-700' : 'text-muted')}>
                {noteStatus === 'saved' ? t.candidateDrawer.noteSaved : noteStatus === 'failed' ? t.candidateDrawer.noteFailed : ''}
              </span>
              <Button size="sm" loading={isSavingNote} leftIcon={<Save className="size-4" aria-hidden="true" />} onClick={saveNote}>
                {t.screening.saveNote}
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </Drawer>
  );
};

export default CandidateDetailDrawer;
