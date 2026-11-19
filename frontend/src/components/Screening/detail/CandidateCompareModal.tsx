import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Minus, RefreshCw, TriangleAlert, X } from 'lucide-react';
import { screeningService } from '../../../services';
import type {
  CompareSkillCell,
  ScoreBreakdown,
  ScreeningCompareResponse,
  ScreeningDecision,
  ScreeningItemResponse,
} from '../../../types';
import { useLanguageStore } from '../../../store';
import { avatarSrc } from '../../../utils';
import {
  Avatar,
  Badge,
  Button,
  cn,
  Modal,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type BadgeTone,
} from '../../../ui';

export interface CandidateCompareModalProps {
  open: boolean;
  onClose: () => void;
  screeningId: number;
  /** id screening item, 2–3 cái, theo thứ tự đã chọn */
  itemIds: number[];
}

const DECISION_TONE: Record<ScreeningDecision, BadgeTone> = {
  SHORTLISTED: 'success',
  REJECTED: 'danger',
  PENDING: 'neutral',
};

const scoreTone = (score: number): BadgeTone => (score >= 80 ? 'success' : score >= 60 ? 'warning' : 'danger');

const COMPONENTS: (keyof ScoreBreakdown)[] = ['skill', 'semantic', 'experience', 'education'];

/** Giá trị cao nhất của một dòng (chỉ khi có ít nhất 2 người có số để so). */
function bestOf(values: (number | null | undefined)[]): number | null {
  const nums = values.filter((v): v is number => typeof v === 'number');
  return nums.length >= 2 ? Math.max(...nums) : null;
}

/**
 * N4b (G82): so sánh 2–3 ứng viên cạnh nhau: điểm, thành phần điểm, kinh nghiệm, học vấn và từng skill của JD.
 * Dữ liệu từ GET /screenings/{id}/compare (điểm đã lưu, phiên ẩn danh đã được backend che).
 * Lỗi hiện ngay trong hộp thoại (không toast khi dialog đang mở).
 */
export const CandidateCompareModal: React.FC<CandidateCompareModalProps> = ({ open, onClose, screeningId, itemIds }) => {
  const { t } = useLanguageStore();
  const tc = t.candidateCompare;

  const query = useQuery({
    queryKey: ['screenings', screeningId, 'compare', itemIds],
    enabled: open && itemIds.length >= 2,
    queryFn: () => screeningService.compareItems(screeningId, itemIds),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={tc.title}
      description={tc.description}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {tc.close}
        </Button>
      }
    >
      {query.isLoading ? (
        <div className="flex flex-col gap-2" role="status" aria-label={t.common.loading}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : query.isError || !query.data ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-control border border-danger-600/30 bg-danger-50 p-4 text-sm text-danger-700">
          <span className="inline-flex items-center gap-2 font-semibold">
            <TriangleAlert className="size-4" aria-hidden="true" />
            {tc.loadFailed}
          </span>
          <Button variant="secondary" size="sm" leftIcon={<RefreshCw className="size-4" aria-hidden="true" />} onClick={() => query.refetch()}>
            {tc.retry}
          </Button>
        </div>
      ) : (
        <CompareContent data={query.data} />
      )}
    </Modal>
  );
};

const CompareContent: React.FC<{ data: ScreeningCompareResponse }> = ({ data }) => {
  const { t } = useLanguageStore();
  const tc = t.candidateCompare;
  const candidates = data.candidates;

  const nameOf = (c: ScreeningItemResponse) =>
    c.blinded ? t.blindMode.candidateAlias.replace('{id}', String(c.id)) : c.candidateName || c.originalFilename || t.screening.unnamedCandidate;

  const decisionLabel = (d: ScreeningDecision) =>
    d === 'SHORTLISTED'
      ? t.screeningDetail.shortlistedStatus
      : d === 'REJECTED'
        ? t.screeningDetail.rejectedStatus
        : t.screeningDetail.pendingStatus;

  const componentLabel: Record<keyof ScoreBreakdown, string> = {
    skill: tc.componentSkill,
    semantic: tc.componentSemantic,
    experience: tc.componentExperience,
    education: tc.componentEducation,
  };

  const requiredRows = data.skills.filter((r) => r.type === 'REQUIRED');
  const requiredCoverage = candidates.map((_, i) =>
    requiredRows.filter((r) => r.cells[i]?.status === 'MATCHED').length,
  );

  /** Một ô số: in đậm + nhãn "Cao nhất" nếu là giá trị lớn nhất của dòng. */
  const numberCell = (value: number | null | undefined, best: number | null, format: (v: number) => string) => (
    <TD className="text-center tabular-nums">
      {typeof value === 'number' ? (
        <span className={cn('inline-flex flex-col items-center', value === best && 'font-bold text-brand-800')}>
          {format(value)}
          {value === best && <span className="text-xs font-semibold text-brand-700">{tc.best}</span>}
        </span>
      ) : (
        <span className="text-muted">{tc.notAvailable}</span>
      )}
    </TD>
  );

  const header = (
    <THead>
      <tr>
        <TH className="w-48">{tc.criterion}</TH>
        {candidates.map((c) => (
          <TH key={c.id} scope="col" className="text-center">
            <div className="flex flex-col items-center gap-1.5 py-1 normal-case">
              <Avatar name={c.blinded ? undefined : c.candidateName} src={avatarSrc(c.candidateAvatarUrl)} size="sm" />
              <span className="max-w-40 truncate text-sm font-bold text-ink">{nameOf(c)}</span>
            </div>
          </TH>
        ))}
      </tr>
    </THead>
  );

  const scores = candidates.map((c) => c.score);
  const bestScore = bestOf(scores);
  const years = candidates.map((c) => c.parsedData?.totalYearsExperience);
  const bestYears = bestOf(years);

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="compare-overview" className="flex flex-col gap-2">
        <h3 id="compare-overview" className="text-sm font-bold text-ink">
          {tc.overview}
        </h3>
        <Table className="min-w-140">
          <caption className="sr-only">{tc.overview}</caption>
          {header}
          <TBody>
            <TR>
              <TH scope="row">{tc.totalScore}</TH>
              {candidates.map((c) => (
                <TD key={c.id} className="text-center">
                  {c.score != null ? (
                    <span className="inline-flex flex-col items-center gap-1">
                      <Badge tone={scoreTone(c.score)} className="tabular-nums">
                        {c.score} / 100
                      </Badge>
                      {c.score === bestScore && <span className="text-xs font-semibold text-brand-700">{tc.best}</span>}
                    </span>
                  ) : (
                    <span className="text-muted">{tc.notScored}</span>
                  )}
                </TD>
              ))}
            </TR>
            {COMPONENTS.map((key) => {
              const values = candidates.map((c) => c.breakdown?.scoreBreakdown?.[key]);
              const best = bestOf(values);
              return (
                <TR key={key}>
                  <TH scope="row" className="font-medium">
                    {componentLabel[key]}
                  </TH>
                  {values.map((v, i) => (
                    <React.Fragment key={candidates[i].id}>{numberCell(v, best, (n) => String(Math.round(n)))}</React.Fragment>
                  ))}
                </TR>
              );
            })}
            <TR>
              <TH scope="row" className="font-medium">
                {tc.years}
              </TH>
              {years.map((v, i) => (
                <React.Fragment key={candidates[i].id}>
                  {numberCell(v, bestYears, (n) => tc.yearsValue.replace('{years}', String(Math.round(n * 10) / 10)))}
                </React.Fragment>
              ))}
            </TR>
            <TR>
              <TH scope="row" className="font-medium">
                {tc.education}
              </TH>
              {candidates.map((c) => (
                <TD key={c.id} className="text-center">
                  {c.parsedData?.highestEducationLevel || <span className="text-muted">{tc.notAvailable}</span>}
                </TD>
              ))}
            </TR>
            <TR>
              <TH scope="row" className="font-medium">
                {tc.decision}
              </TH>
              {candidates.map((c) => (
                <TD key={c.id} className="text-center">
                  <Badge tone={DECISION_TONE[c.decision ?? 'PENDING']}>{decisionLabel(c.decision ?? 'PENDING')}</Badge>
                </TD>
              ))}
            </TR>
          </TBody>
        </Table>
      </section>

      <section aria-labelledby="compare-skills" className="flex flex-col gap-2">
        <h3 id="compare-skills" className="text-sm font-bold text-ink">
          {tc.skillsTitle}
        </h3>
        {data.skills.length === 0 ? (
          <p className="text-sm text-muted">{tc.noSkills}</p>
        ) : (
          <Table className="min-w-140">
            <caption className="sr-only">{tc.skillsTitle}</caption>
            {header}
            <TBody>
              {requiredRows.length > 0 && (
                <TR>
                  <TH scope="row" className="font-medium">
                    {tc.required}
                  </TH>
                  {candidates.map((c, i) => (
                    <TD key={c.id} className="text-center text-sm font-semibold tabular-nums">
                      {tc.coverage.replace('{count}', String(requiredCoverage[i])).replace('{total}', String(requiredRows.length))}
                    </TD>
                  ))}
                </TR>
              )}
              {data.skills.map((row) => (
                <TR key={row.skill}>
                  <TH scope="row" className="font-medium">
                    <span className="flex flex-wrap items-center gap-1.5">
                      {row.skill}
                      <Badge tone={row.type === 'REQUIRED' ? 'brand' : 'neutral'}>
                        {row.type === 'REQUIRED' ? tc.required : tc.preferred}
                      </Badge>
                    </span>
                  </TH>
                  {row.cells.map((cell, i) => (
                    <TD key={candidates[i].id} className="text-center">
                      <SkillCellView cell={cell} />
                    </TD>
                  ))}
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </section>
    </div>
  );
};

/** Biểu tượng kèm chữ (không chỉ dựa vào màu). */
const SkillCellView: React.FC<{ cell: CompareSkillCell | null }> = ({ cell }) => {
  const { t } = useLanguageStore();
  const tc = t.candidateCompare;
  if (!cell) return <span className="text-xs text-muted">{tc.unknown}</span>;
  if (cell.status === 'MATCHED') {
    return (
      <Badge tone="success">
        <Check className="size-3.5" aria-hidden="true" />
        {tc.matched}
      </Badge>
    );
  }
  if (cell.status === 'PARTIAL') {
    return (
      <Badge tone="warning">
        <Minus className="size-3.5" aria-hidden="true" />
        {tc.partial.replace('{skill}', cell.candidateHas || '?')}
      </Badge>
    );
  }
  return (
    <Badge tone="danger">
      <X className="size-3.5" aria-hidden="true" />
      {tc.missing}
    </Badge>
  );
};

export default CandidateCompareModal;
