import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Calendar, Clock, GraduationCap, RefreshCw, Search, Sparkles, Users } from 'lucide-react';
import { toast } from 'sonner';
import { jdService, pipelineService } from '../services';
import type { JdResponse, JobApplicationResponse } from '../types';
import { CloseJobDialog, JobDescriptionModal, ApplyJobModal, JdApplicantsModal } from '../components/JD';
import { JobRecommendationsCard } from '../components/Match';
import { NewMatchDialog } from '../components/Match';
import { useAuthStore, useLanguageStore } from '../store';
import { Badge, Button, Card, cn, ConfirmDialog, EmptyState, Input, PageHeader, Select, Skeleton, Tabs } from '../ui';

const POPULAR_SKILL_TAGS = ['Java', 'Spring Boot', 'React', 'TypeScript', 'Python', 'Docker', 'Redis', 'MySQL', 'AWS', 'Node.js'];

type ExpFilter = 'ALL' | 'FRESHER' | 'MID' | 'SENIOR';
type JobsTab = 'ALL' | 'APPLIED';

const JOBS_KEY = ['jobs', 'explore'];
const APPS_KEY = ['applications', 'me'];

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? '';

const jdSkills = (jd: JdResponse) => ({
  required: jd.parsedData?.requiredSkills || jd.requiredSkills?.map((s) => s.canonicalName) || [],
  preferred: jd.parsedData?.preferredSkills || jd.preferredSkills?.map((s) => s.canonicalName) || [],
});

function Kpi({ label, value, loading }: { label: string; value: React.ReactNode; loading: boolean }) {
  return (
    <Card className="flex flex-col gap-1.5 px-5 py-4">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {loading ? <Skeleton className="h-8 w-16" /> : <span className="text-3xl font-extrabold tabular-nums text-ink">{value}</span>}
    </Card>
  );
}

/** Trang Việc làm (U6c): ứng viên tìm và ứng tuyển; nhà tuyển dụng xem JD đang mở, ứng viên và đóng/mở tuyển. */
export const ExploreJobsPage: React.FC = () => {
  // U6f: "So khớp với CV của tôi" mở hộp thoại với JD này
  const [matchDialog, setMatchDialog] = useState<{ open: boolean; nonce: number; jd?: { id: number; title: string } }>({ open: false, nonce: 0 });
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { t, lang } = useLanguageStore();
  const isRecruiter = user?.role === 'RECRUITER' || user?.role === 'ADMIN';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [expFilter, setExpFilter] = useState<ExpFilter>('ALL');
  const [activeTab, setActiveTab] = useState<JobsTab>('ALL');

  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [applyJd, setApplyJd] = useState<JdResponse | null>(null);
  const [applicantsJd, setApplicantsJd] = useState<JdResponse | null>(null);
  const [withdrawApp, setWithdrawApp] = useState<JobApplicationResponse | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [closingJd, setClosingJd] = useState<JdResponse | null>(null);

  const jobsQuery = useQuery({ queryKey: JOBS_KEY, queryFn: () => jdService.getExploreJobs() });
  const appsQuery = useQuery({
    queryKey: APPS_KEY,
    queryFn: () => jdService.getMyApplications(),
    enabled: !isRecruiter,
  });

  const jobs = useMemo(() => jobsQuery.data ?? [], [jobsQuery.data]);
  const applications = useMemo(() => appsQuery.data ?? [], [appsQuery.data]);
  const appByJdId = useMemo(() => new Map(applications.map((a) => [a.jdId, a])), [applications]);
  const isApplied = (jd: JdResponse) => appByJdId.has(jd.id) || !!jd.hasApplied;

  const openCount = jobs.filter((jd) => jd.status !== 'CLOSED').length;
  const appliedCount = jobs.filter(isApplied).length;
  const totalApplicants = jobs.reduce((sum, jd) => sum + (jd.applicationsCount || 0), 0);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const skill = selectedSkill?.toLowerCase();
    return jobs.filter((jd) => {
      if (activeTab === 'APPLIED' && !appByJdId.has(jd.id) && !jd.hasApplied) return false;
      if (q && !jd.title.toLowerCase().includes(q) && !jd.rawText.toLowerCase().includes(q)) return false;
      if (skill) {
        const { required, preferred } = jdSkills(jd);
        if (![...required, ...preferred].some((s) => s.toLowerCase() === skill)) return false;
      }
      const exp = jd.parsedData?.minYears ?? jd.minYears ?? 0;
      if (expFilter === 'FRESHER') return exp < 1;
      if (expFilter === 'MID') return exp >= 1 && exp < 3;
      if (expFilter === 'SENIOR') return exp >= 3;
      return true;
    });
  }, [jobs, activeTab, appByJdId, searchQuery, selectedSkill, expFilter]);

  const formatExperience = (years: number | null | undefined) => {
    if (years == null) return t.common.notSpecified;
    if (years === 0) return t.common.fresher;
    if (lang === 'vi') return `${years} ${t.common.years}`;
    return `${years} ${years === 1 ? 'Year' : 'Years'}`;
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: JOBS_KEY });
    if (!isRecruiter) queryClient.invalidateQueries({ queryKey: APPS_KEY });
  };

  const withdraw = async () => {
    if (!withdrawApp) return;
    setIsWithdrawing(true);
    try {
      // N18 (Q6): rút đơn = Đã loại (nhà tuyển dụng vẫn thấy lịch sử), không xóa
      await pipelineService.withdrawApplication(withdrawApp.id);
      setWithdrawApp(null);
      toast.success(t.exploreJobsPage.withdrawSuccess);
      refresh();
    } catch (err: unknown) {
      setWithdrawApp(null);
      toast.error(apiMessage(err) || t.exploreJobsPage.withdrawFailed);
    } finally {
      setIsWithdrawing(false);
    }
  };

  const toggleStatus = async (jd: JdResponse) => {
    // N32: đóng tin qua hộp thoại (loại người còn lại, rút offer); mở lại thì đổi trạng thái thẳng
    if (jd.status !== 'CLOSED') {
      setClosingJd(jd);
      return;
    }
    const nextStatus = 'OPEN';
    setTogglingId(jd.id);
    try {
      await jdService.updateJdStatus(jd.id, nextStatus);
      queryClient.setQueryData<JdResponse[]>(JOBS_KEY, (prev) =>
        prev?.map((item) => (item.id === jd.id ? { ...item, status: nextStatus } : item)),
      );
      toast.success(t.exploreJobsPage.statusUpdated);
    } catch (err: unknown) {
      toast.error(apiMessage(err) || t.exploreJobsPage.statusUpdateFailed);
    } finally {
      setTogglingId(null);
    }
  };

  const loading = jobsQuery.isLoading;
  const hasFilters = searchQuery.trim() !== '' || selectedSkill !== null || expFilter !== 'ALL';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.exploreJobsPage.pageTitle}
        description={t.exploreJobsPage.pageSubtitle}
        actions={
          <Button
            variant="secondary"
            onClick={refresh}
            loading={jobsQuery.isFetching && !loading}
            leftIcon={<RefreshCw className="size-4" aria-hidden="true" />}
          >
            {t.jobsPage.refreshList}
          </Button>
        }
      />

      {/* N26: gợi ý việc làm theo CV (chỉ ứng viên) */}
      {!isRecruiter && <JobRecommendationsCard onView={setViewJdId} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Kpi label={t.exploreJobsPage.openPositions} value={openCount} loading={loading} />
        {isRecruiter ? (
          <Kpi label={t.exploreJobsPage.kpiApplicants} value={totalApplicants} loading={loading} />
        ) : (
          <Kpi label={t.exploreJobsPage.appliedCount} value={appliedCount} loading={loading || appsQuery.isLoading} />
        )}
        <Kpi label={t.exploreJobsPage.kpiTotal} value={jobs.length} loading={loading} />
      </div>

      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <Input
            containerClassName="flex-1"
            aria-label={t.common.search}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.exploreJobsPage.searchPlaceholder}
            leftIcon={<Search className="size-4" aria-hidden="true" />}
          />
          <Select
            containerClassName="md:w-56"
            aria-label={t.exploreJobsPage.experienceFilter}
            value={expFilter}
            onChange={(e) => setExpFilter(e.target.value as ExpFilter)}
            options={[
              { value: 'ALL', label: `${t.exploreJobsPage.experienceFilter}: ${t.common.all}` },
              { value: 'FRESHER', label: t.talentPoolPage.fresherOnly },
              { value: 'MID', label: t.talentPoolPage.midLevel },
              { value: 'SENIOR', label: t.talentPoolPage.seniorLevel },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.exploreJobsPage.skillFilter}>
          <span className="mr-1 text-xs font-semibold text-muted">{t.exploreJobsPage.skillFilter}</span>
          {POPULAR_SKILL_TAGS.map((skill) => {
            const active = selectedSkill === skill;
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedSkill(active ? null : skill)}
                className={cn(
                  'rounded-chip border px-2.5 py-1 text-xs font-semibold transition-colors',
                  active ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-surface text-ink-soft hover:border-brand-300',
                )}
              >
                {skill}
              </button>
            );
          })}
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedSkill(null);
                setExpFilter('ALL');
              }}
            >
              {t.exploreJobsPage.clearFilters}
            </Button>
          )}
        </div>
      </Card>

      {!isRecruiter && (
        <Tabs<JobsTab>
          ariaLabel={t.exploreJobsPage.pageTitle}
          idPrefix="jobs"
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'ALL', label: t.exploreJobsPage.allJobs, count: jobs.length },
            { id: 'APPLIED', label: t.exploreJobsPage.myApplications, count: appliedCount },
          ]}
        />
      )}

      <div
        id={!isRecruiter ? `jobs-panel-${activeTab}` : undefined}
        role={!isRecruiter ? "tabpanel" : undefined}
        aria-labelledby={!isRecruiter ? `jobs-tab-${activeTab}` : undefined}
      >
        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-56 w-full rounded-card" />
            ))}
          </div>
        ) : jobsQuery.isError ? (
          <EmptyState
            icon={<Briefcase className="size-5" />}
            title={t.exploreJobsPage.loadFailed}
            action={
              <Button variant="secondary" onClick={refresh}>
                {t.jobsPage.refreshList}
              </Button>
            }
          />
        ) : filteredJobs.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="size-5" />}
            title={activeTab === 'APPLIED' ? t.exploreJobsPage.noApplicationsYet : t.exploreJobsPage.noJobsFound}
            description={activeTab === 'APPLIED' ? t.exploreJobsPage.noApplicationsYetDesc : t.exploreJobsPage.noJobsFoundDesc}
            action={
              activeTab === 'APPLIED' ? (
                <Button variant="secondary" onClick={() => setActiveTab('ALL')}>
                  {t.exploreJobsPage.allJobs}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredJobs.map((jd) => {
              const { required, preferred } = jdSkills(jd);
              const minYears = jd.parsedData?.minYears ?? jd.minYears;
              const educationLevel = jd.parsedData?.educationLevel ?? jd.educationLevel;
              const applied = isApplied(jd);
              const app = appByJdId.get(jd.id);
              const isClosed = jd.status === 'CLOSED';
              return (
                <li key={jd.id}>
                  <Card className="flex h-full flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-ink">{jd.title}</h2>
                        <p className="text-sm text-ink-soft">{jd.companyName || t.exploreJobsPage.noCompany}</p>
                        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                          <li className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" aria-hidden="true" />
                            {formatExperience(minYears)}
                          </li>
                          <li className="inline-flex items-center gap-1">
                            <GraduationCap className="size-3.5" aria-hidden="true" />
                            {educationLevel || t.common.notSpecified}
                          </li>
                          <li className="inline-flex items-center gap-1">
                            <Calendar className="size-3.5" aria-hidden="true" />
                            {new Date(jd.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                          </li>
                        </ul>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <Badge tone={isClosed ? 'neutral' : 'success'} dot={!isClosed}>
                          {isClosed ? t.exploreJobsPage.closedHiring : t.exploreJobsPage.activeHiring}
                        </Badge>
                        {applied && <Badge tone="brand">{t.exploreJobsPage.applied}</Badge>}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-semibold text-muted">
                        {t.jobsPage.requiredSkills} ({required.length})
                      </p>
                      {required.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {required.slice(0, 8).map((s) => (
                            <li key={s}>
                              <Badge tone="brand">{s}</Badge>
                            </li>
                          ))}
                          {required.length > 8 && (
                            <li>
                              <Badge>+{required.length - 8}</Badge>
                            </li>
                          )}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted">{t.common.notSpecified}</p>
                      )}
                      {preferred.length > 0 && (
                        <>
                          <p className="mt-1 text-xs font-semibold text-muted">{t.jobsPage.preferredSkills}</p>
                          <ul className="flex flex-wrap gap-1.5">
                            {preferred.slice(0, 6).map((s) => (
                              <li key={s}>
                                <Badge tone="info">{s}</Badge>
                              </li>
                            ))}
                            {preferred.length > 6 && (
                              <li>
                                <Badge>+{preferred.length - 6}</Badge>
                              </li>
                            )}
                          </ul>
                        </>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
                      <Button variant="ghost" size="sm" onClick={() => setViewJdId(jd.id)}>
                        {t.exploreJobsPage.viewDetails}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setMatchDialog((m) => ({ open: true, nonce: m.nonce + 1, jd: { id: jd.id, title: jd.title } }))}
                        leftIcon={<Sparkles className="size-4" aria-hidden="true" />}
                      >
                        {t.exploreJobsPage.quickMatch}
                      </Button>

                      <div className="ml-auto flex flex-wrap items-center gap-2">
                        {isRecruiter ? (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setApplicantsJd(jd)}
                              leftIcon={<Users className="size-4" aria-hidden="true" />}
                            >
                              {t.jobsPage.viewApplicants} ({jd.applicationsCount || 0})
                            </Button>
                            <Button variant="secondary" size="sm" loading={togglingId === jd.id} onClick={() => toggleStatus(jd)}>
                              {isClosed ? t.exploreJobsPage.reopenHiring : t.exploreJobsPage.closeHiring}
                            </Button>
                          </>
                        ) : applied ? (
                          app && app.status !== 'HIRED' && app.status !== 'REJECTED' && (
                            <Button variant="secondary" size="sm" onClick={() => setWithdrawApp(app)}>
                              {t.exploreJobsPage.withdraw}
                            </Button>
                          )
                        ) : (
                          <Button size="sm" disabled={isClosed} onClick={() => setApplyJd(jd)}>
                            {isClosed ? t.exploreJobsPage.closedHiring : t.exploreJobsPage.applyNow}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <JobDescriptionModal isOpen={viewJdId !== null} onClose={() => setViewJdId(null)} jdId={viewJdId} />

      <ApplyJobModal
        key={applyJd?.id ?? 'none'}
        isOpen={applyJd !== null}
        onClose={() => setApplyJd(null)}
        jd={applyJd}
        onSuccess={refresh}
      />

      <JdApplicantsModal isOpen={applicantsJd !== null} onClose={() => setApplicantsJd(null)} jd={applicantsJd} />

      <ConfirmDialog
        open={withdrawApp !== null}
        onClose={() => !isWithdrawing && setWithdrawApp(null)}
        onConfirm={withdraw}
        title={t.exploreJobsPage.withdrawTitle}
        message={t.exploreJobsPage.withdrawMessage.replace('{title}', withdrawApp?.jdTitle || '')}
        confirmLabel={t.exploreJobsPage.withdraw}
        danger
        loading={isWithdrawing}
      />
      <NewMatchDialog
        key={matchDialog.nonce}
        open={matchDialog.open}
        jd={matchDialog.jd}
        onClose={() => setMatchDialog((m) => ({ ...m, open: false }))}
      />
      <CloseJobDialog
        jd={closingJd}
        onClose={() => setClosingJd(null)}
        onClosed={(updated) => {
          queryClient.setQueryData<JdResponse[]>(JOBS_KEY, (prev) => prev?.map((item) => (item.id === updated.id ? { ...item, status: 'CLOSED' } : item)));
          queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
          queryClient.invalidateQueries({ queryKey: ['jds', 'mine'] });
          toast.success(t.closeJob.closed);
        }}
      />
    </div>
  );
};

export default ExploreJobsPage;
