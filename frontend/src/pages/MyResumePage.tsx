import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Briefcase, FileText, GraduationCap, Plus, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { jdService, matchingService, resumeService } from '../services';
import type { MatchResponse, ResumeResponse } from '../types';
import { OpenToRecruitersToggle, ParsedResumeModal, ResumeUploadModal } from '../components/Resume';
import { NewMatchDialog } from '../components/Match';
import { TOAST_MESSAGES } from '../constants';
import { useLanguageStore } from '../store';
import { formatYearsExperience } from '../utils';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  PageHeader,
  Skeleton,
  cn,
} from '../ui';

const isProcessing = (r: ResumeResponse) => r.status === 'UPLOADED' || r.status === 'PROCESSING';

const allSkills = (r: ResumeResponse) => [
  ...(r.parsedData?.skills?.languages ?? []),
  ...(r.parsedData?.skills?.frameworks ?? []),
  ...(r.parsedData?.skills?.databases ?? []),
  ...(r.parsedData?.skills?.cloud ?? []),
  ...(r.parsedData?.skills?.tools ?? []),
];

/** Nền điểm theo mức: ≥ 75 xanh đậm, ≥ 50 matcha, còn lại xám. */
const scoreClass = (score: number) =>
  score >= 75 ? 'bg-brand-700 text-white' : score >= 50 ? 'bg-brand-200 text-brand-900' : 'bg-brand-50 text-ink-soft border border-line';

function Kpi({ label, value, suffix, loading }: { label: string; value: React.ReactNode; suffix?: string; loading?: boolean }) {
  return (
    <Card className="flex flex-col gap-1.5 px-5 py-4">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {loading ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <span className="text-3xl font-extrabold text-ink tabular-nums">
          {value}
          {suffix && <span className="text-base font-bold text-muted"> {suffix}</span>}
        </span>
      )}
    </Card>
  );
}

function ResumeCard({
  resume,
  previousName,
  onMatch,
  onView,
  onNewVersion,
  onDelete,
}: {
  resume: ResumeResponse;
  previousName?: string;
  onMatch: () => void;
  onView: () => void;
  onNewVersion: () => void;
  onDelete: () => void;
}) {
  const { t } = useLanguageStore();
  const data = resume.parsedData;
  const ready = resume.status === 'READY';
  const processing = isProcessing(resume);
  const skills = allSkills(resume);
  const title = data?.fullName || resume.originalFilename.replace(/\.[^/.]+$/, '');

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-control',
              ready ? 'bg-brand-100 text-brand-700' : 'bg-surface-muted text-muted',
            )}
          >
            <FileText className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-ink" title={resume.originalFilename}>
              {title}
            </h3>
            <p className="truncate text-xs text-muted">
              {resume.originalFilename} · {new Date(resume.createdAt).toLocaleDateString()}
              {previousName && ` · ${t.resumes.newVersionOf.replace('{name}', previousName)}`}
            </p>
          </div>
        </div>
        {ready && <Badge tone="success">{t.resumes.ready}</Badge>}
        {processing && (
          <Badge tone="warning" dot>
            {t.resumes.processing}
          </Badge>
        )}
        {resume.status === 'FAILED' && <Badge tone="danger">{t.resumes.failed}</Badge>}
      </div>

      {ready && data && (
        <div className="flex flex-col gap-3">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="size-4 text-muted" aria-hidden="true" />
              {formatYearsExperience(data.totalYearsExperience)} {t.resumes.yrsExperience}
            </span>
            {data.highestEducationLevel && (
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="size-4 text-muted" aria-hidden="true" />
                {data.highestEducationLevel}
              </span>
            )}
          </p>
          {skills.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
              {skills.slice(0, 6).map((s) => (
                <li key={s} className="rounded-chip bg-brand-50 px-2.5 py-1 text-xs font-semibold text-ink-soft">
                  {s}
                </li>
              ))}
              {skills.length > 6 && (
                <li className="rounded-chip px-1.5 py-1 text-xs font-semibold text-muted">
                  {t.resumes.moreSkills.replace('{count}', String(skills.length - 6))}
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      {processing && (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-sm text-muted">{t.resumes.analyzing}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-brand-100">
            <div className="h-full w-3/5 rounded-full bg-brand-500 motion-safe:animate-pulse" />
          </div>
        </div>
      )}

      {resume.status === 'FAILED' && (
        <p className="flex items-start gap-2 text-sm text-danger-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t.resumes.failedHint}
        </p>
      )}

      {/* N28: ứng viên tự chọn cho nhà tuyển dụng tìm thấy CV */}
      {ready && <OpenToRecruitersToggle resume={resume} />}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {ready && (
          <>
            <Button size="sm" leftIcon={<Sparkles className="size-4" aria-hidden="true" />} onClick={onMatch}>
              {t.resumes.matchWithJd}
            </Button>
            <Button size="sm" variant="secondary" onClick={onView}>
              {t.resumes.viewAnalysis}
            </Button>
            <Button size="sm" variant="ghost" onClick={onNewVersion}>
              {t.resumes.uploadNewVersion}
            </Button>
          </>
        )}
        <IconButton
          label={t.resumes.deleteResume}
          icon={<Trash2 className="size-4" aria-hidden="true" />}
          size="sm"
          onClick={onDelete}
          className="ml-auto hover:bg-danger-50 hover:text-danger-700"
        />
      </div>
    </Card>
  );
}

function RecentMatches({ matches, loading }: { matches: MatchResponse[]; loading: boolean }) {
  const { t } = useLanguageStore();
  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-base font-bold text-ink">{t.resumes.recentMatches}</h2>
        <Link to="/history" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900">
          {t.resumes.viewAllMatches}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {loading ? (
        <div className="flex flex-col gap-3 p-5">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : matches.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted">{t.resumes.noMatchesYet}</p>
      ) : (
        <ul className="divide-y divide-line">
          {matches.map((m) => (
            <li key={m.id}>
              <Link
                to={`/matches/${m.id}`}
                className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-brand-50"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold text-ink">{m.jdTitle}</span>
                  <span className="truncate text-xs text-muted">
                    {m.missingSkills?.length
                      ? t.resumes.missingPrefix.replace('{skills}', m.missingSkills.slice(0, 3).join(', '))
                      : t.resumes.allSkillsMatched}
                  </span>
                </span>
                <span className={cn('shrink-0 rounded-control px-2.5 py-1 text-sm font-extrabold tabular-nums', scoreClass(m.score))}>
                  {m.score}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** CV của tôi (U6a): số liệu, danh sách CV dạng thẻ, match gần đây. */
export const MyResumePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { t } = useLanguageStore();

  const [upload, setUpload] = useState<{ open: boolean; previousId?: number; nonce: number }>({ open: false, nonce: 0 });
  const [viewing, setViewing] = useState<ResumeResponse | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  // U6f: so khớp mới là hộp thoại, mở từ thẻ CV thì chọn sẵn CV đó
  const [matchDialog, setMatchDialog] = useState<{ open: boolean; nonce: number; resumeId?: number }>({ open: false, nonce: 0 });
  const openMatch = (resumeId?: number) => setMatchDialog((m) => ({ open: true, nonce: m.nonce + 1, resumeId }));

  const resumesQuery = useQuery({
    queryKey: ['resumes', 'me'],
    queryFn: () => resumeService.getMyResumes(),
    // CV đang được AI phân tích thì tự làm mới tới khi xong
    refetchInterval: (q) => ((q.state.data ?? []).some(isProcessing) ? 4000 : false),
  });
  const matchesQuery = useQuery({
    queryKey: ['matches', 'me', 'recent'],
    queryFn: () => matchingService.getMyMatches(1, 50),
  });
  const applicationsQuery = useQuery({
    queryKey: ['applications', 'me'],
    queryFn: () => jdService.getMyApplications(),
  });

  const resumes = resumesQuery.data ?? [];
  const matches = matchesQuery.data?.items ?? [];
  const nameOf = new Map(resumes.map((r) => [r.id, r.parsedData?.fullName || r.originalFilename]));
  const bestScore = matches.length > 0 ? Math.max(...matches.map((m) => m.score)) : null;

  const openUpload = (previousId?: number) => setUpload((u) => ({ open: true, previousId, nonce: u.nonce + 1 }));

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setDeleting(true);
    try {
      await resumeService.deleteResume(deleteId);
      setDeleteId(null);
      await queryClient.invalidateQueries({ queryKey: ['resumes', 'me'] });
      toast.success(TOAST_MESSAGES.DELETE_SUCCESS);
    } catch (err: unknown) {
      setDeleteId(null);
      toast.error((err as Error).message || 'Failed to delete resume');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.resumes.title}
        description={t.resumes.pageLead}
        actions={
          <>
            <Button variant="secondary" onClick={() => openMatch()}>
              {t.resumes.matchWithJd}
            </Button>
            <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => openUpload()}>
              {t.resumes.uploadResume}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Kpi label={t.resumes.kpiReady} value={resumes.filter((r) => r.status === 'READY').length} loading={resumesQuery.isLoading} />
        <Kpi label={t.resumes.kpiBestScore} value={bestScore ?? '–'} suffix={bestScore !== null ? '/ 100' : undefined} loading={matchesQuery.isLoading} />
        <Kpi label={t.resumes.kpiApplied} value={applicationsQuery.data?.length ?? 0} loading={applicationsQuery.isLoading} />
      </div>

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <section aria-labelledby="cv-list-title" className="flex min-w-0 flex-1 flex-col gap-3">
          <h2 id="cv-list-title" className="text-base font-bold text-ink">
            {t.resumes.listTitle}
          </h2>

          {resumesQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Skeleton className="h-48 rounded-card" />
              <Skeleton className="h-48 rounded-card" />
            </div>
          ) : resumes.length === 0 ? (
            <EmptyState
              icon={<FileText className="size-6" />}
              title={t.resumes.noResumesTitle}
              description={t.resumes.noResumesDesc}
              action={
                <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => openUpload()}>
                  {t.resumes.uploadFirstResume}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {resumes.map((r) => (
                <ResumeCard
                  key={r.id}
                  resume={r}
                  previousName={r.previousResumeId ? nameOf.get(r.previousResumeId) : undefined}
                  onMatch={() => openMatch(r.id)}
                  onView={() => setViewing(r)}
                  onNewVersion={() => openUpload(r.id)}
                  onDelete={() => setDeleteId(r.id)}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="w-full shrink-0 xl:w-96">
          <RecentMatches matches={matches.slice(0, 5)} loading={matchesQuery.isLoading} />
        </aside>
      </div>

      {/* key: mỗi lần mở là một form mới, chọn sẵn đúng bản cũ */}
      <ResumeUploadModal
        key={upload.nonce}
        isOpen={upload.open}
        defaultPreviousResumeId={upload.previousId}
        onClose={() => setUpload((u) => ({ ...u, open: false }))}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['resumes', 'me'] })}
        existingResumes={resumes}
      />

      <ParsedResumeModal
        isOpen={viewing !== null}
        resume={viewing}
        onClose={() => setViewing(null)}
        defaultTab="pdf"
        onDelete={(id) => {
          setViewing(null);
          setDeleteId(id);
        }}
      />

      <NewMatchDialog
        key={matchDialog.nonce}
        open={matchDialog.open}
        initialResumeId={matchDialog.resumeId}
        onClose={() => setMatchDialog((m) => ({ ...m, open: false }))}
      />

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title={t.resumes.deleteModalTitle}
        message={t.resumes.deleteModalMessage}
        confirmLabel={t.resumes.deleteConfirm}
        danger
        loading={deleting}
      />
    </div>
  );
};

export default MyResumePage;
