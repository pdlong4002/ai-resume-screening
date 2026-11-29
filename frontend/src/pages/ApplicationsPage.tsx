import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Calendar, CalendarClock, ClipboardList, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { jdService, pipelineService } from '../services';
import type { JobApplicationResponse, JobApplicationStatus } from '../types';
import { APPLICATION_PIPELINE, APPLICATION_STATUS_TONE } from '../utils';
import { CvLinkRequestsCard, JobDescriptionModal } from '../components/JD';
import { useLanguageStore } from '../store';
import { Badge, Button, Card, cn, ConfirmDialog, EmptyState, Modal, PageHeader, Skeleton, Textarea } from '../ui';

const MY_APPS_KEY = ['applications', 'me'];

/** N20: lịch phỏng vấn của đơn (chỉ khi đơn đang ở bước Phỏng vấn). */
const InterviewCard: React.FC<{ app: JobApplicationResponse }> = ({ app }) => {
  const { t, lang } = useLanguageStore();
  const iv = app.interview;
  if (!iv || app.status !== 'INTERVIEW') return null;
  return (
    <section className="mt-3 flex flex-col gap-1 rounded-control border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm">
      <h3 className="flex items-center gap-1.5 font-bold text-ink">
        <CalendarClock className="size-4 text-brand-700" aria-hidden="true" />
        {t.interview.candidateTitle}
      </h3>
      <p className="font-semibold text-ink">
        {new Date(iv.at).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'full', timeStyle: 'short' })}
        {' · '}
        {t.interview.modes[iv.mode]}
      </p>
      {iv.location && <p className="break-all text-ink-soft">{iv.location}</p>}
      {iv.message && <p className="whitespace-pre-line text-muted">{iv.message}</p>}
    </section>
  );
};

/** Số ngày còn lại tới hạn (làm tròn xuống); dùng như daysInStage của bảng Tuyển dụng. */
function daysUntil(iso: string, now = Date.now()): number {
  return Math.floor((new Date(iso).getTime() - now) / 86_400_000);
}

/**
 * N5: các bước Đã nộp → Đang xem xét → Vào vòng trong → Phỏng vấn → Offer → Đã tuyển (N18).
 * Bước hiện tại và các bước đã qua được tô màu; chữ "đã qua / bước hiện tại" cho trình đọc màn hình.
 * Hồ sơ bị từ chối thì chỉ hiện một dòng ghi chú thay cho thanh bước.
 */
const PipelineSteps: React.FC<{ status: JobApplicationStatus }> = ({ status }) => {
  const { t } = useLanguageStore();
  if (status === 'REJECTED') {
    return <p className="text-sm text-muted">{t.applicationsPage.rejectedNote}</p>;
  }
  const current = APPLICATION_PIPELINE.indexOf(status);
  return (
    <ol aria-label={t.applicationsPage.pipelineLabel} className="flex flex-wrap items-center gap-1.5">
      {APPLICATION_PIPELINE.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step} className="flex items-center gap-1.5" aria-current={active ? 'step' : undefined}>
            {i > 0 && <span aria-hidden="true" className={cn('h-0.5 w-4 rounded-full', i <= current ? 'bg-brand-600' : 'bg-line')} />}
            <span
              className={cn(
                'rounded-chip px-2 py-0.5 text-xs font-semibold',
                active ? 'bg-brand-700 text-white' : done ? 'bg-brand-100 text-brand-800' : 'bg-surface-muted text-muted',
              )}
            >
              {t.applicationsPage.status[step]}
              {(done || active) && (
                <span className="sr-only"> ({active ? t.applicationsPage.stepCurrent : t.applicationsPage.stepDone})</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

/** N18 (G110): offer gần nhất của một đơn: chờ trả lời (Nhận / Từ chối), quá hạn, hoặc kết quả. */
const OfferCard: React.FC<{
  app: JobApplicationResponse;
  onAccept: (app: JobApplicationResponse) => void;
  onDecline: (app: JobApplicationResponse) => void;
}> = ({ app, onAccept, onDecline }) => {
  const { t, lang } = useLanguageStore();
  const to = t.candidateOffer;
  const offer = app.offer;
  if (!offer || offer.status === 'WITHDRAWN' || offer.status === 'EXPIRED') return null;
  // F23: đã nhận offer nhưng sau đó bị hủy (Đã loại): không hiện "Bạn đã nhận offer này" nữa
  if (offer.status === 'ACCEPTED' && app.status === 'REJECTED') return null;
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(locale) : '—');

  if (offer.status === 'ACCEPTED' || offer.status === 'DECLINED') {
    return (
      <p className={cn('rounded-control px-3 py-2 text-sm font-semibold', offer.status === 'ACCEPTED' ? 'bg-success-50 text-success-700' : 'bg-surface-muted text-ink-soft')}>
        {offer.status === 'ACCEPTED' ? to.accepted : to.declined}
      </p>
    );
  }

  const daysLeft = offer.expiresAt ? daysUntil(offer.expiresAt) : null;
  return (
    <section aria-labelledby={`offer-${app.id}`} className="flex flex-col gap-3 rounded-card border border-brand-300 bg-brand-50 p-4">
      <h3 id={`offer-${app.id}`} className="text-sm font-bold text-ink">
        {to.title}
      </h3>
      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted">{to.startDate}</dt>
          <dd className="font-semibold text-ink">{fmt(offer.startDate)}</dd>
        </div>
        {offer.salaryText && (
          <div>
            <dt className="text-xs text-muted">{to.salary}</dt>
            <dd className="font-semibold text-ink">{offer.salaryText}</dd>
          </div>
        )}
        {offer.expiresAt && (
          <div>
            <dt className="text-xs text-muted">{to.expiresAt}</dt>
            <dd className={cn('font-semibold', offer.expired ? 'text-danger-700' : 'text-warning-700')}>
              {fmt(offer.expiresAt)}
              {!offer.expired && daysLeft != null && ` (${daysLeft <= 0 ? to.lastDay : to.daysLeft.replace('{days}', String(daysLeft))})`}
            </dd>
          </div>
        )}
      </dl>
      {offer.note && <p className="whitespace-pre-line rounded-control bg-surface px-3 py-2 text-sm text-ink-soft">{offer.note}</p>}
      {offer.expired ? (
        <p className="text-sm font-semibold text-danger-700">{to.expired}</p>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => onDecline(app)}>
            {to.decline}
          </Button>
          <Button onClick={() => onAccept(app)}>{to.accept}</Button>
        </div>
      )}
    </section>
  );
};

/** N18 (G110): lịch sử đơn, chỉ tải khi mở ra. Ứng viên không thấy ai chuyển bước và lý do loại. */
const HistoryDetails: React.FC<{ applicationId: number }> = ({ applicationId }) => {
  const { t, lang } = useLanguageStore();
  const [open, setOpen] = useState(false);
  const history = useQuery({
    queryKey: ['pipeline', 'history', applicationId],
    queryFn: () => pipelineService.getHistory(applicationId),
    enabled: open,
  });
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  return (
    <details onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer text-sm font-semibold text-brand-800">{t.candidateOffer.history}</summary>
      <div className="mt-2 text-sm text-ink-soft">
        {history.isLoading ? (
          <Skeleton className="h-6" />
        ) : history.isError ? (
          <p role="alert" className="text-danger-700">
            {t.candidateOffer.historyFailed}
          </p>
        ) : (
          <ol className="flex flex-wrap gap-x-3 gap-y-1">
            {(history.data ?? []).map((e, i) => (
              <li key={`${e.createdAt}-${i}`}>
                {e.fromStatus ? t.applicationsPage.status[e.toStatus] : t.candidateOffer.historyCreated}{' '}
                <time dateTime={e.createdAt} className="text-muted">
                  {new Date(e.createdAt).toLocaleDateString(locale)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
};

/** Đơn ứng tuyển của ứng viên: trạng thái, offer (Nhận / Từ chối), lịch sử, xem JD, rút đơn. */
export const ApplicationsPage: React.FC = () => {
  const { t, lang } = useLanguageStore();
  const to = t.candidateOffer;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [withdrawApp, setWithdrawApp] = useState<JobApplicationResponse | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [acceptApp, setAcceptApp] = useState<JobApplicationResponse | null>(null);
  const [declineApp, setDeclineApp] = useState<JobApplicationResponse | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [responding, setResponding] = useState(false);
  const [declineError, setDeclineError] = useState(false);

  const query = useQuery({
    queryKey: MY_APPS_KEY,
    queryFn: () => jdService.getMyApplications() as Promise<JobApplicationResponse[]>,
  });
  const apps = query.data ?? [];

  const refresh = (applicationId: number) => {
    queryClient.invalidateQueries({ queryKey: MY_APPS_KEY });
    queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
    queryClient.invalidateQueries({ queryKey: ['pipeline', 'history', applicationId] });
  };

  // N18 (Q6): rút đơn = chuyển sang Đã loại (nhà tuyển dụng vẫn thấy lịch sử), không xóa
  const withdraw = async () => {
    if (!withdrawApp) return;
    const app = withdrawApp;
    setWithdrawing(true);
    try {
      await pipelineService.withdrawApplication(app.id);
      setWithdrawApp(null);
      refresh(app.id);
      toast.success(t.exploreJobsPage.withdrawSuccess);
    } catch {
      setWithdrawApp(null);
      toast.error(t.exploreJobsPage.withdrawFailed);
    } finally {
      setWithdrawing(false);
    }
  };

  // Nhận offer: hộp xác nhận không có chỗ báo lỗi, nên lỗi thì đóng hộp rồi mới toast
  const accept = async () => {
    if (!acceptApp?.offer) return;
    const app = acceptApp;
    setResponding(true);
    try {
      await pipelineService.respondOffer(app.offer!.id, true);
      setAcceptApp(null);
      refresh(app.id);
      toast.success(to.acceptedToast);
    } catch {
      setAcceptApp(null);
      toast.error(to.respondFailed);
    } finally {
      setResponding(false);
    }
  };

  // Từ chối: lỗi hiện ngay trong hộp thoại; xong thì đóng rồi toast
  const decline = async () => {
    if (!declineApp?.offer) return;
    const app = declineApp;
    setResponding(true);
    setDeclineError(false);
    try {
      await pipelineService.respondOffer(app.offer!.id, false, declineReason.trim() || undefined);
      setDeclineApp(null);
      refresh(app.id);
      toast.success(to.declinedToast);
    } catch {
      setDeclineError(true);
    } finally {
      setResponding(false);
    }
  };

  const canWithdraw = (app: JobApplicationResponse) => app.status !== 'HIRED' && app.status !== 'REJECTED';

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

      {/* N19: CV nhà tuyển dụng tải lên mang email của mình */}
      <CvLinkRequestsCard />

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
              <Card className="flex flex-col gap-3 p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-bold text-ink">{app.jdTitle}</h2>
                      <Badge tone={APPLICATION_STATUS_TONE[app.status] ?? 'neutral'}>{t.applicationsPage.status[app.status] ?? app.status}</Badge>
                      {app.invitedByRecruiter && <Badge tone="info">{t.applicationsPage.invitedBadge}</Badge>}
                    </div>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                      <span className="truncate">{app.resumeFilename}</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-4" aria-hidden="true" />
                        <time dateTime={app.createdAt}>{new Date(app.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}</time>
                      </span>
                    </p>
                    <PipelineSteps status={app.status} />
                    {app.status === 'REJECTED' && app.rejectionMessage && (
                      <div className="rounded-control bg-surface px-3 py-2 text-sm">
                        <p className="text-xs font-semibold text-muted">{t.messageTemplates.fromRecruiter}</p>
                        <p className="whitespace-pre-line text-ink-soft">{app.rejectionMessage}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="ghost" size="sm" leftIcon={<Eye className="size-4" aria-hidden="true" />} onClick={() => setViewJdId(app.jdId)}>
                      {t.jobsPage.viewDetails}
                    </Button>
                    {canWithdraw(app) && (
                      <Button variant="secondary" size="sm" onClick={() => setWithdrawApp(app)}>
                        {t.exploreJobsPage.withdraw}
                      </Button>
                    )}
                  </div>
                </div>
                <InterviewCard app={app} />
                <OfferCard
                  app={app}
                  onAccept={setAcceptApp}
                  onDecline={(a) => {
                    setDeclineReason('');
                    setDeclineError(false);
                    setDeclineApp(a);
                  }}
                />
                <HistoryDetails applicationId={app.id} />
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
      <ConfirmDialog
        open={acceptApp !== null}
        onClose={() => setAcceptApp(null)}
        onConfirm={accept}
        title={to.acceptTitle}
        message={to.acceptMessage.replace('{title}', acceptApp?.jdTitle ?? '')}
        confirmLabel={to.accept}
        loading={responding}
      />
      <Modal
        open={declineApp !== null}
        onClose={() => {
          if (!responding) setDeclineApp(null);
        }}
        closeOnBackdrop={!responding}
        size="sm"
        title={to.declineTitle}
        description={declineApp?.jdTitle}
        footer={
          <>
            <Button variant="secondary" disabled={responding} onClick={() => setDeclineApp(null)}>
              {to.cancel}
            </Button>
            <Button variant="danger" loading={responding} onClick={decline}>
              {to.declineConfirm}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Textarea label={to.declineReason} rows={3} maxLength={500} value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} />
          {declineError && (
            <p role="alert" className="rounded-control bg-danger-50 px-3 py-2 text-sm text-danger-700">
              {to.respondFailed}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default ApplicationsPage;
