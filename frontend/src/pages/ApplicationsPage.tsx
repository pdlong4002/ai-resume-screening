import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Calendar, ClipboardList, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { jdService } from '../services';
import type { JobApplicationResponse, JobApplicationStatus } from '../types';
import { JobDescriptionModal } from '../components/JD';
import { useLanguageStore } from '../store';
import { Badge, Button, Card, ConfirmDialog, EmptyState, PageHeader, Skeleton, type BadgeTone } from '../ui';

const STATUS_TONE: Record<JobApplicationStatus, BadgeTone> = {
  APPLIED: 'info',
  REVIEWING: 'warning',
  SHORTLISTED: 'success',
  REJECTED: 'danger',
};

/** Đơn ứng tuyển của ứng viên (trang riêng, trước là một tab trong Việc làm): trạng thái, xem JD, rút đơn. */
export const ApplicationsPage: React.FC = () => {
  const { t, lang } = useLanguageStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [withdrawApp, setWithdrawApp] = useState<JobApplicationResponse | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const query = useQuery({
    queryKey: ['applications', 'me'],
    queryFn: () => jdService.getMyApplications() as Promise<JobApplicationResponse[]>,
  });
  const apps = query.data ?? [];

  const withdraw = async () => {
    if (!withdrawApp) return;
    setWithdrawing(true);
    try {
      await jdService.deleteJobApplication(withdrawApp.id);
      setWithdrawApp(null);
      queryClient.invalidateQueries({ queryKey: ['applications', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
      toast.success(t.exploreJobsPage.withdrawSuccess);
    } catch {
      setWithdrawApp(null);
      toast.error(t.exploreJobsPage.withdrawFailed);
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.applicationsPage.title}
        description={t.applicationsPage.lead}
        actions={
          <Button leftIcon={<Briefcase className="size-4" aria-hidden="true" />} onClick={() => navigate('/explore-jobs')}>
            {t.applicationsPage.findJobs}
          </Button>
        }
      />

      {query.isLoading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : apps.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title={t.applicationsPage.empty}
          description={t.applicationsPage.emptyHint}
          action={<Button onClick={() => navigate('/explore-jobs')}>{t.applicationsPage.findJobs}</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {apps.map((app) => (
            <li key={app.id}>
              <Card className="flex flex-col gap-3 p-5 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-ink">{app.jdTitle}</h2>
                    <Badge tone={STATUS_TONE[app.status] ?? 'neutral'}>{t.applicationsPage.status[app.status] ?? app.status}</Badge>
                  </div>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="truncate">{app.resumeFilename}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-4" aria-hidden="true" />
                      <time dateTime={app.createdAt}>{new Date(app.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}</time>
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="ghost" size="sm" leftIcon={<Eye className="size-4" aria-hidden="true" />} onClick={() => setViewJdId(app.jdId)}>
                    {t.jobsPage.viewDetails}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setWithdrawApp(app)}>
                    {t.exploreJobsPage.withdraw}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <JobDescriptionModal isOpen={viewJdId !== null} onClose={() => setViewJdId(null)} jdId={viewJdId} />
      <ConfirmDialog
        open={withdrawApp !== null}
        onClose={() => setWithdrawApp(null)}
        onConfirm={withdraw}
        title={t.exploreJobsPage.withdrawTitle}
        message={t.exploreJobsPage.withdrawMessage.replace('{title}', withdrawApp?.jdTitle ?? '')}
        confirmLabel={t.exploreJobsPage.withdraw}
        danger
        loading={withdrawing}
      />
    </div>
  );
};

export default ApplicationsPage;
