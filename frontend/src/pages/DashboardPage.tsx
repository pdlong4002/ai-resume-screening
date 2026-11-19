import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Briefcase, Layers, Plus, Sparkles, UploadCloud } from 'lucide-react';
import { jdService, matchingService, resumeService, screeningService } from '../services';
import type { JobApplicationResponse, JobApplicationStatus } from '../types';
import { ScreeningStatusBadge } from '../components/Screening';
import { useAuthStore, useLanguageStore } from '../store';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, PageHeader, Skeleton, type BadgeTone } from '../ui';

const scoreTone = (score: number): BadgeTone => (score >= 75 ? 'success' : score >= 50 ? 'warning' : 'danger');
const STATUS_TONE: Record<JobApplicationStatus, BadgeTone> = {
  APPLIED: 'info',
  REVIEWING: 'warning',
  SHORTLISTED: 'success',
  REJECTED: 'danger',
};

function Kpi({ label, value, loading, to }: { label: string; value: React.ReactNode; loading: boolean; to?: string }) {
  const body = (
    <Card className="flex h-full flex-col gap-1.5 px-5 py-4 transition-colors hover:border-brand-300">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {loading ? <Skeleton className="h-8 w-16" /> : <span className="text-3xl font-extrabold tabular-nums text-ink">{value}</span>}
    </Card>
  );
  return to ? (
    <Link to={to} className="rounded-card">
      {body}
    </Link>
  ) : (
    body
  );
}

function ListCard({ title, to, linkLabel, loading, empty, children }: {
  title: string;
  to: string;
  linkLabel: string;
  loading: boolean;
  empty: string | null;
  children: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={title}
        actions={
          <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
            {linkLabel}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />
      <CardBody className="flex-1">
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : empty ? (
          <p className="text-sm text-muted">{empty}</p>
        ) : (
          children
        )}
      </CardBody>
    </Card>
  );
}

/** Tổng quan ứng viên: CV, điểm, đơn ứng tuyển, kỹ năng nên học (gộp skill còn thiếu qua mọi lần match). */
function CandidateDashboard() {
  const { t, lang } = useLanguageStore();
  const navigate = useNavigate();
  const resumes = useQuery({ queryKey: ['resumes', 'me'], queryFn: () => resumeService.getMyResumes() });
  const matches = useQuery({ queryKey: ['matches', 'me', 'recent'], queryFn: () => matchingService.getMyMatches(1, 50) });
  const apps = useQuery({
    queryKey: ['applications', 'me'],
    queryFn: () => jdService.getMyApplications() as Promise<JobApplicationResponse[]>,
  });

  const matchList = useMemo(() => matches.data?.items ?? [], [matches.data]);
  const bestScore = matchList.length ? Math.max(...matchList.map((m) => m.score)) : null;
  // Kỹ năng thiếu ở nhiều JD nhất: học cái này lợi nhất
  const skillGaps = useMemo(() => {
    const counts = new Map<string, number>();
    matchList.forEach((m) => (m.missingSkills ?? []).forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [matchList]);
  const appList = apps.data ?? [];
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US');

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.dashboard.readyCvs} value={(resumes.data ?? []).filter((r) => r.status === 'READY').length} loading={resumes.isLoading} to="/my-resume" />
        <Kpi label={t.dashboard.bestScore} value={bestScore ?? '–'} loading={matches.isLoading} to="/history" />
        <Kpi label={t.dashboard.matches} value={matches.data?.totalElements ?? 0} loading={matches.isLoading} to="/history" />
        <Kpi label={t.dashboard.applications} value={appList.length} loading={apps.isLoading} to="/applications" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ListCard
          title={t.dashboard.skillGaps}
          to="/history"
          linkLabel={t.dashboard.seeMatches}
          loading={matches.isLoading}
          empty={skillGaps.length === 0 ? t.dashboard.skillGapsEmpty : null}
        >
          <p className="mb-3 text-sm text-muted">{t.dashboard.skillGapsHint}</p>
          <ul className="flex flex-col gap-2">
            {skillGaps.map(([skill, count]) => (
              <li key={skill} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-ink">{skill}</span>
                <Badge tone="warning">{t.dashboard.missingIn.replace('{count}', String(count))}</Badge>
              </li>
            ))}
          </ul>
        </ListCard>

        <ListCard
          title={t.dashboard.recentMatches}
          to="/history"
          linkLabel={t.dashboard.seeAll}
          loading={matches.isLoading}
          empty={matchList.length === 0 ? t.dashboard.noMatches : null}
        >
          <ul className="flex flex-col gap-2">
            {matchList.slice(0, 5).map((m) => (
              <li key={m.id}>
                <Link to={`/matches/${m.id}`} className="flex items-center justify-between gap-3 rounded-control px-2 py-1.5 hover:bg-brand-50">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{m.jdTitle}</span>
                    <span className="block text-xs text-muted">{date(m.createdAt)}</span>
                  </span>
                  <Badge tone={scoreTone(m.score)} className="tabular-nums">
                    {m.score}/100
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        </ListCard>

        <ListCard
          title={t.dashboard.recentApplications}
          to="/applications"
          linkLabel={t.dashboard.seeAll}
          loading={apps.isLoading}
          empty={appList.length === 0 ? t.dashboard.noApplications : null}
        >
          <ul className="flex flex-col gap-2">
            {appList.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-2 py-1.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{a.jdTitle}</span>
                  <span className="block text-xs text-muted">{date(a.createdAt)}</span>
                </span>
                <Badge tone={STATUS_TONE[a.status] ?? 'neutral'}>{t.applicationsPage.status[a.status] ?? a.status}</Badge>
              </li>
            ))}
          </ul>
        </ListCard>
      </div>

      {(resumes.data ?? []).length === 0 && !resumes.isLoading && (
        <EmptyState
          icon={<UploadCloud className="size-6" />}
          title={t.dashboard.firstCvTitle}
          description={t.dashboard.firstCvHint}
          action={<Button onClick={() => navigate('/my-resume')}>{t.dashboard.uploadCv}</Button>}
        />
      )}
    </>
  );
}

/** Tổng quan recruiter: tin đang mở, ứng viên, phiên đang chạy, kho; phiên gần đây, tin nhiều ứng viên nhất. */
function RecruiterDashboard() {
  const { t, lang } = useLanguageStore();
  const jds = useQuery({ queryKey: ['jds', 'mine'], queryFn: () => jdService.getMyJobDescriptions() });
  const screenings = useQuery({ queryKey: ['screenings', 'mine'], queryFn: () => screeningService.getMyScreenings(1, 100) });
  const pool = useQuery({ queryKey: ['talentPool', 'count'], queryFn: () => resumeService.getTalentPool({ page: 1, size: 1 }) });

  const jdList = jds.data ?? [];
  const screeningList = screenings.data?.items ?? [];
  const topJds = [...jdList].sort((a, b) => (b.applicationsCount ?? 0) - (a.applicationsCount ?? 0)).slice(0, 5);
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US');

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.dashboard.openJobs} value={jdList.filter((j) => j.status !== 'CLOSED').length} loading={jds.isLoading} to="/jobs" />
        <Kpi label={t.dashboard.applicants} value={jdList.reduce((n, j) => n + (j.applicationsCount ?? 0), 0)} loading={jds.isLoading} to="/jobs" />
        <Kpi label={t.dashboard.runningScreenings} value={screeningList.filter((s) => s.status === 'PENDING').length} loading={screenings.isLoading} to="/screenings" />
        <Kpi label={t.dashboard.talentPool} value={pool.data?.totalElements ?? 0} loading={pool.isLoading} to="/talent-pool" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ListCard
          title={t.dashboard.recentScreenings}
          to="/screenings"
          linkLabel={t.dashboard.seeAll}
          loading={screenings.isLoading}
          empty={screeningList.length === 0 ? t.dashboard.noScreenings : null}
        >
          <ul className="flex flex-col gap-2">
            {screeningList.slice(0, 5).map((s) => (
              <li key={s.id}>
                <Link to={`/screenings/${s.id}`} className="flex items-center justify-between gap-3 rounded-control px-2 py-1.5 hover:bg-brand-50">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{s.name}</span>
                    <span className="block text-xs text-muted">
                      {t.dashboard.screeningCounts
                        .replace('{total}', String(s.totalResumes))
                        .replace('{shortlisted}', String(s.shortlistedCount))}{' '}
                      · {date(s.createdAt)}
                    </span>
                  </span>
                  <ScreeningStatusBadge status={s.status} />
                </Link>
              </li>
            ))}
          </ul>
        </ListCard>

        <ListCard
          title={t.dashboard.topJobs}
          to="/jobs"
          linkLabel={t.dashboard.seeAll}
          loading={jds.isLoading}
          empty={jdList.length === 0 ? t.dashboard.noJobs : null}
        >
          <ul className="flex flex-col gap-2">
            {topJds.map((j) => (
              <li key={j.id} className="flex items-center justify-between gap-3 px-2 py-1.5">
                <span className="flex min-w-0 items-center gap-2">
                  <Briefcase className="size-4 shrink-0 text-brand-700" aria-hidden="true" />
                  <span className="truncate text-sm font-semibold text-ink">{j.title}</span>
                </span>
                <Badge tone={j.status === 'CLOSED' ? 'neutral' : 'brand'} className="tabular-nums">
                  {t.dashboard.applicantCount.replace('{count}', String(j.applicationsCount ?? 0))}
                </Badge>
              </li>
            ))}
          </ul>
        </ListCard>
      </div>
    </>
  );
}

/** Tổng quan (N16, G100): trang đầu tiên sau khi đăng nhập, nội dung theo vai trò. */
export const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const { t } = useLanguageStore();
  const navigate = useNavigate();
  const isRecruiter = user?.role === 'RECRUITER' || user?.role === 'ADMIN';
  const firstName = user?.fullName?.trim().split(/\s+/).pop() ?? '';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.dashboard.greeting.replace('{name}', firstName)}
        description={isRecruiter ? t.dashboard.recruiterLead : t.dashboard.candidateLead}
        actions={
          isRecruiter ? (
            <>
              <Button variant="secondary" leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => navigate('/jobs')}>
                {t.dashboard.newJob}
              </Button>
              <Button leftIcon={<Layers className="size-4" aria-hidden="true" />} onClick={() => navigate('/screenings/new')}>
                {t.dashboard.newScreening}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" leftIcon={<UploadCloud className="size-4" aria-hidden="true" />} onClick={() => navigate('/my-resume')}>
                {t.dashboard.uploadCv}
              </Button>
              <Button leftIcon={<Sparkles className="size-4" aria-hidden="true" />} onClick={() => navigate('/explore-jobs')}>
                {t.dashboard.findJobs}
              </Button>
            </>
          )
        }
      />
      {isRecruiter ? <RecruiterDashboard /> : <CandidateDashboard />}
    </div>
  );
};

export default DashboardPage;
