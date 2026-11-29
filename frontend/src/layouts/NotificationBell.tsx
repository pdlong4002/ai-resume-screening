import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { notificationService } from '../services';
import type { NotificationResponse } from '../types';
import { useAuthStore, useLanguageStore } from '../store';
import { Button, cn, Drawer, EmptyState, IconButton, Skeleton } from '../ui';
import { formatRelativeTime } from '../utils';

const PAGE_STEP = 10;
/** Không real-time (ngoài phạm vi spec): hỏi lại số chưa đọc mỗi phút và khi quay lại tab. */
const UNREAD_POLL_MS = 60_000;

/**
 * N5c (G85): chuông thông báo trên thanh trên + ngăn kéo danh sách thông báo.
 * Bấm một thông báo: đánh dấu đã đọc rồi mở trang Đơn ứng tuyển.
 */
export function NotificationBell() {
  const { t, lang } = useLanguageStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(PAGE_STEP);
  const [markingAll, setMarkingAll] = useState(false);

  const unreadQuery = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: notificationService.getUnreadCount,
    refetchInterval: UNREAD_POLL_MS,
  });
  const unread = unreadQuery.data ?? 0;

  const listQuery = useQuery({
    queryKey: ['notifications', 'list', size],
    queryFn: () => notificationService.getMyNotifications(1, size),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  const items = listQuery.data?.items ?? [];
  const hasMore = (listQuery.data?.totalElements ?? 0) > items.length;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });

  const messageOf = (n: NotificationResponse) => {
    const title = n.metadata?.jdTitle || t.notifications.unknownJob;
    if (n.type === 'OFFER_SENT') return t.notifications.offerSent.replace('{title}', title);
    if (n.type === 'APPLICATION_INVITED') return t.notifications.invited.replace('{title}', title);
    if (n.type === 'CV_LINK_REQUESTED')
      return t.notifications.cvLinkRequested.replace('{company}', n.metadata?.company || t.cvLink.anEmployer).replace('{title}', title);
    if (n.type === 'INTERVIEW_SCHEDULED' && n.metadata?.at) {
      const date = new Date(n.metadata.at).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
      return t.notifications.interviewScheduled.replace('{title}', title).replace('{date}', date);
    }
    if (n.type === 'OFFER_RESPONDED') {
      const name = n.metadata?.candidateName || t.notifications.someone;
      const template = n.metadata?.accepted ? t.notifications.offerAccepted : t.notifications.offerDeclined;
      return template.replace('{name}', name).replace('{title}', title);
    }
    const to = n.metadata?.to;
    if (n.type === 'APPLICATION_STATUS_CHANGED' && to) {
      if (to === 'REJECTED') return t.notifications.applicationRejected.replace('{title}', title);
      const status = t.applicationsPage.status[to] ?? to;
      return t.notifications.applicationStatus.replace('{title}', title).replace('{status}', status);
    }
    // Loại thông báo mới mà bản FE này chưa biết: câu chung thay vì "chuyển sang: ."
    return t.notifications.generic.replace('{title}', title);
  };

  const openNotification = async (n: NotificationResponse) => {
    if (!n.read) {
      try {
        await notificationService.markRead(n.id);
      } catch {
        // Không đánh dấu được thì vẫn mở trang; lần sau thông báo vẫn hiện là chưa đọc
      }
      refresh();
    }
    setOpen(false);
    // N18: thông báo cho recruiter (ứng viên trả lời offer) mở thẳng bảng Tuyển dụng của tin đó
    if (n.type === 'OFFER_RESPONDED' && n.metadata?.jdId) {
      queryClient.invalidateQueries({ queryKey: ['pipeline', n.metadata.jdId] });
      navigate(`/pipeline?jd=${n.metadata.jdId}`);
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['applications', 'me'] });
    queryClient.invalidateQueries({ queryKey: ['cvLinkRequests'] });
    navigate('/applications');
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
    } finally {
      setMarkingAll(false);
      refresh();
    }
  };

  const label = unread > 0 ? t.notifications.openWithCount.replace('{count}', String(unread)) : t.notifications.open;

  return (
    <>
      <div className="relative">
        <IconButton
          label={label}
          icon={<Bell className="size-5" aria-hidden="true" />}
          onClick={() => {
            setSize(PAGE_STEP);
            setOpen(true);
          }}
        />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-danger-600 px-1 text-xs font-bold leading-5 text-white tabular-nums"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        size="md"
        title={t.notifications.title}
        footer={
          unread > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="size-4" aria-hidden="true" />}
              loading={markingAll}
              onClick={markAllRead}
            >
              {t.notifications.markAllRead}
            </Button>
          )
        }
      >
        {listQuery.isLoading ? (
          <div className="flex flex-col gap-2" role="status" aria-label={t.common.loading}>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : listQuery.isError ? (
          <EmptyState
            icon={<BellOff className="size-6" />}
            title={t.notifications.loadFailed}
            action={
              <Button variant="secondary" onClick={() => listQuery.refetch()}>
                {t.notifications.retry}
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState icon={<Bell className="size-6" />} title={t.notifications.empty} description={user?.role === 'CANDIDATE' ? t.notifications.emptyHint : t.notifications.emptyHintRecruiter} />
        ) : (
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openNotification(n)}
                    className={cn(
                      'flex w-full cursor-pointer items-start gap-3 rounded-control border px-3 py-2.5 text-left transition-colors hover:bg-brand-50',
                      n.read ? 'border-line bg-surface' : 'border-brand-300 bg-brand-50',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-600')}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className={cn('text-sm text-ink', !n.read && 'font-semibold')}>
                        {!n.read && <span className="sr-only">{t.notifications.unread}: </span>}
                        {messageOf(n)}
                      </span>
                      <time dateTime={n.createdAt} className="text-xs text-muted">
                        {formatRelativeTime(n.createdAt, lang)}
                      </time>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {hasMore && (
              <Button variant="ghost" size="sm" loading={listQuery.isFetching} onClick={() => setSize((s) => s + PAGE_STEP)}>
                {t.notifications.loadMore}
              </Button>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}

export default NotificationBell;
