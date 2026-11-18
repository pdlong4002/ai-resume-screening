import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Calendar, ChevronRight, Clock, Download, Eye, FileCheck2, Layers, Plus, RefreshCw, Search, Trash2, Users, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { screeningService } from '../services';
import type { ScreeningResponse } from '../types';
import { JobDescriptionModal } from '../components/JD';
import { ScreeningStatusBadge } from '../components/Screening';
import { useLanguageStore } from '../store';
import { Badge, Button, Card, cn, ConfirmDialog, EmptyState, IconButton, Input, PageHeader, Skeleton, TabPanel, Tabs } from '../ui';

const SCREENINGS_KEY = ['screenings', 'mine'];
type StatusFilter = 'ALL' | 'COMPLETED' | 'PENDING';

function Kpi({ label, value, loading }: { label: string; value: React.ReactNode; loading: boolean }) {
  return (
    <Card className="flex flex-col gap-1.5 px-5 py-4">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {loading ? <Skeleton className="h-8 w-16" /> : <span className="text-3xl font-extrabold tabular-nums text-ink">{value}</span>}
    </Card>
  );
}

/** Danh sách phiên lọc hồ sơ (U6h): số liệu, tìm kiếm, lọc trạng thái, xuất CSV, xóa. */
export const ScreeningsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, lang } = useLanguageStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<ScreeningResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [exportingId, setExportingId] = useState<number | null>(null);
  const [viewJdId, setViewJdId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: SCREENINGS_KEY,
    queryFn: () => screeningService.getMyScreenings(1, 100),
    // Còn phiên đang xử lý thì tự làm mới để badge trạng thái và số CV cập nhật
    refetchInterval: (q) => ((q.state.data?.items ?? []).some((s) => s.status === 'PENDING') ? 5000 : false),
  });
  const screenings = useMemo(() => query.data?.items ?? [], [query.data]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return screenings.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q) && !s.jdTitle.toLowerCase().includes(q)) return false;
      // Tab "Hoàn thành" gồm mọi phiên đã chạy xong, kể cả PARTIAL / FAILED (G29)
      if (statusFilter === 'PENDING') return s.status === 'PENDING';
      if (statusFilter === 'COMPLETED') return s.status !== 'PENDING';
      return true;
    });
  }, [screenings, searchQuery, statusFilter]);

  const pendingCount = screenings.filter((s) => s.status === 'PENDING').length;
  const totalResumes = screenings.reduce((sum, s) => sum + (s.totalResumes || 0), 0);
  const totalShortlisted = screenings.reduce((sum, s) => sum + (s.shortlistedCount || 0), 0);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setIsDeleting(true);
    try {
      await screeningService.deleteScreening(target.id);
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: SCREENINGS_KEY });
      toast.success(t.screeningsList.deleted);
    } catch (err: unknown) {
      // Đóng hộp xác nhận trước để toast lỗi không bị nền tối che
      setDeleteTarget(null);
      toast.error((err as Error).message || t.screeningsList.deleteFailed);
    } finally {
      setIsDeleting(false);
    }
  };

  const exportCsv = async (s: ScreeningResponse) => {
    setExportingId(s.id);
    try {
      const blob = await screeningService.exportScreeningCsv(s.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screening-${s.id}-${s.name.toLowerCase().replace(/\s+/g, '-')}-results.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(t.screeningsList.exportFailed);
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.screeningPage.pageTitle}
        description={t.screeningPage.pageSubtitle}
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className={cn('size-4', query.isFetching && 'animate-spin')} aria-hidden="true" />}
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              {t.screeningPage.refreshList}
            </Button>
            <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => navigate('/screenings/new')}>
              {t.screening.newCampaignBtn}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.screening.totalCampaigns} value={screenings.length} loading={query.isLoading} />
        <Kpi label={t.screening.cvsScreened} value={totalResumes} loading={query.isLoading} />
        <Kpi label={t.screening.shortlisted} value={totalShortlisted} loading={query.isLoading} />
        <Kpi label={t.screening.inProgressStatus} value={pendingCount} loading={query.isLoading} />
      </div>

      <Card role="search" aria-label={t.screeningsList.filtersLabel} className="flex flex-col gap-3 p-4 md:flex-row md:items-end">
        <Input
          label={t.matchHistoryPage.searchLabel}
          containerClassName="flex-1"
          leftIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t.screening.campaignSearchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Tabs
          items={[
            { id: 'ALL', label: t.common.all, count: screenings.length },
            { id: 'COMPLETED', label: t.screening.completed, count: screenings.length - pendingCount },
            { id: 'PENDING', label: t.screening.inProgressStatus, count: pendingCount },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
          ariaLabel={t.screeningsList.statusLabel}
          idPrefix="screening-status"
        />
      </Card>

      <TabPanel tab={statusFilter} idPrefix="screening-status">
        {query.isLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : query.isError ? (
          <EmptyState
            icon={<Layers className="size-6" />}
            title={t.screeningsList.loadFailed}
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                {t.screeningPage.refreshList}
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Layers className="size-6" />}
            title={screenings.length === 0 ? t.screeningPage.noCampaignsYet : t.screeningPage.noMatchingCampaigns}
            description={screenings.length === 0 ? t.screeningPage.noCampaignsYetDesc : t.screeningPage.noMatchingCampaignsDesc}
            action={
              screenings.length === 0 ? (
                <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => navigate('/screenings/new')}>
                  {t.screeningPage.createCampaign}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {filtered.map((s) => (
              <li key={s.id}>
                <Card className="flex flex-col gap-4 p-5 transition-colors hover:border-brand-300 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="truncate text-base font-bold text-ink">
                        <Link to={`/screenings/${s.id}`} className="hover:underline">
                          {s.name}
                        </Link>
                      </h2>
                      <ScreeningStatusBadge status={s.status} />
                      {s.blindMode && <Badge tone="neutral">{t.blindMode.label}</Badge>}
                    </div>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{s.jdTitle}</span>
                        {s.jdId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            leftIcon={<Eye className="size-3.5" aria-hidden="true" />}
                            onClick={() => setViewJdId(s.jdId)}
                          >
                            {t.jdModal.quickView}
                          </Button>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-4" aria-hidden="true" />
                        <time dateTime={s.createdAt}>{new Date(s.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}</time>
                      </span>
                    </p>
                    <ul className="flex flex-wrap items-center gap-2 text-sm">
                      <li>
                        <Badge tone="neutral">
                          <Users className="size-3.5" aria-hidden="true" />
                          {s.totalResumes || 0} {t.screeningPage.total}
                        </Badge>
                      </li>
                      <li>
                        <Badge tone="success">
                          <FileCheck2 className="size-3.5" aria-hidden="true" />
                          {s.shortlistedCount || 0} {t.screeningPage.shortlisted}
                        </Badge>
                      </li>
                      <li>
                        <Badge tone="danger">
                          <XCircle className="size-3.5" aria-hidden="true" />
                          {s.rejectedCount || 0} {t.screeningPage.rejected}
                        </Badge>
                      </li>
                      <li>
                        <Badge tone="neutral">
                          <Clock className="size-3.5" aria-hidden="true" />
                          {s.pendingCount || 0} {t.screeningPage.pending}
                        </Badge>
                      </li>
                    </ul>
                  </div>

                  <div className="flex items-center justify-end gap-1 border-t border-line pt-3 md:border-0 md:pt-0">
                    <IconButton
                      size="sm"
                      label={`${t.screening.exportCsv}: ${s.name}`}
                      icon={<Download className={cn('size-4', exportingId === s.id && 'motion-safe:animate-pulse')} aria-hidden="true" />}
                      disabled={exportingId === s.id}
                      onClick={() => exportCsv(s)}
                    />
                    <IconButton
                      size="sm"
                      label={t.screeningsList.deleteLabel.replace('{name}', s.name)}
                      icon={<Trash2 className="size-4" aria-hidden="true" />}
                      className="hover:bg-danger-50 hover:text-danger-700"
                      onClick={() => setDeleteTarget(s)}
                    />
                    <Link
                      to={`/screenings/${s.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-control px-3 text-sm font-semibold text-brand-700 hover:bg-brand-100"
                    >
                      {t.screeningsList.open}
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </TabPanel>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={t.screeningPage.deleteCampaignTitle}
        message={t.screeningPage.deleteCampaignMessage}
        confirmLabel={t.screeningPage.deleteCampaignConfirm}
        danger
        loading={isDeleting}
      />

      <JobDescriptionModal isOpen={viewJdId !== null} onClose={() => setViewJdId(null)} jdId={viewJdId} />
    </div>
  );
};

export default ScreeningsPage;
