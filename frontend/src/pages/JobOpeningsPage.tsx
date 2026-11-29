import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Eye, Pencil, Plus, RefreshCw, Rocket, Search, Trash2, Users, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { jdService } from '../services';
import type { JdPostingDetails, JdResponse } from '../types';
import {
  CloseJobDialog,
  EditJobDialog,
  JobDescriptionModal,
  JdApplicantsModal,
  JdWeightsModal,
  JobPostingFields,
  JobPostingMeta,
  salaryRangeInvalid,
  toWorkMode,
} from '../components/JD';
import { useAuthStore, useLanguageStore } from '../store';
import {
  Badge,
  Button,
  Card,
  cn,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  TabPanel,
  Tabs,
  Textarea,
} from '../ui';

const JDS_KEY = ['jds', 'mine'];
type SourceFilter = 'ALL' | 'CUSTOM' | 'SAMPLE';
type CreateMode = 'sample' | 'custom';

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? (err as Error).message ?? '';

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

/**
 * Tạo tin tuyển dụng (U6g): chọn JD mẫu hoặc dán nội dung. AI phân tích ở nền (P3) nên có thể mất
 * vài giây; tiến độ và lỗi hiện trong hộp thoại, tạo xong mới đóng rồi toast. Trang gọi đặt `key`.
 */
function CreateJdDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (jd: JdResponse) => void }) {
  const { t } = useLanguageStore();
  const [mode, setMode] = useState<CreateMode>('sample');
  const [pickedSampleId, setPickedSampleId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [posting, setPosting] = useState<JdPostingDetails>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const samplesQuery = useQuery({
    queryKey: ['jds', 'samples'],
    queryFn: () => jdService.getSampleJds(),
    enabled: open,
    staleTime: 5 * 60_000,
  });
  const samples = samplesQuery.data ?? [];
  const sampleId = pickedSampleId ?? samples[0]?.id ?? null;

  const close = () => {
    if (!submitting) onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'sample' && sampleId === null) {
      setError(t.matchDialog.errorNoSample);
      return;
    }
    if (mode === 'custom' && !text.trim()) {
      setError(t.matchDialog.errorNoText);
      return;
    }
    if (mode === 'custom' && salaryRangeInvalid(posting)) return;
    setSubmitting(true);
    try {
      const jd = await jdService.createJobDescription(
        mode === 'sample' ? { sampleId: sampleId ?? undefined } : { title: title.trim() || undefined, text: text.trim(), posting },
      );
      onCreated(jd);
    } catch (err: unknown) {
      setError(apiMessage(err) || t.jobOpenings.createFailed);
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      closeOnBackdrop={!submitting}
      size="lg"
      title={t.jobsPage.createNewJd}
      description={t.jobOpenings.createLead}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={submitting}>
            {t.ui.cancel}
          </Button>
          <Button type="submit" form="create-jd-form" loading={submitting} leftIcon={<Plus className="size-4" aria-hidden="true" />}>
            {t.jobsPage.createNewJd}
          </Button>
        </>
      }
    >
      <form id="create-jd-form" onSubmit={submit} className="flex flex-col gap-4">
        <Tabs
          items={[
            { id: 'sample', label: t.newScreening.sampleJds },
            { id: 'custom', label: t.newScreening.pasteCustomJd },
          ]}
          value={mode}
          onChange={setMode}
          ariaLabel={t.jobOpenings.sourceLabel}
          idPrefix="create-jd"
        />
        <TabPanel tab={mode} idPrefix="create-jd">
          {mode === 'sample' ? (
            samplesQuery.isLoading ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </div>
            ) : samples.length === 0 ? (
              <p className="text-sm text-muted">{t.matchDialog.noSamples}</p>
            ) : (
              <fieldset disabled={submitting}>
                <legend className="mb-3 text-sm text-muted">{t.newScreening.sampleJdsDesc}</legend>
                <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                  {samples.map((s) => (
                    <li key={s.id}>
                      <label
                        className={cn(
                          'flex cursor-pointer items-start gap-3 rounded-card border px-3.5 py-3 transition-colors',
                          sampleId === s.id ? 'border-brand-600 bg-brand-50' : 'border-line hover:border-brand-300',
                        )}
                      >
                        <input
                          type="radio"
                          name="create-jd-sample"
                          className="mt-1 size-4 accent-brand-700"
                          checked={sampleId === s.id}
                          onChange={() => setPickedSampleId(s.id)}
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-ink">{s.title}</span>
                          <span className="block text-xs text-muted">
                            {s.minYears ? `${s.minYears} ${t.common.years}` : t.common.fresher} ·{' '}
                            {s.educationLevel || t.common.notSpecified}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )
          ) : (
            <fieldset disabled={submitting} className="flex flex-col gap-3">
              <Input
                label={t.newScreening.jobPositionTitle}
                placeholder={t.newScreening.jobTitlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Textarea
                label={t.newScreening.jdContent}
                required
                rows={8}
                placeholder={t.newScreening.jdContentPlaceholder}
                hint={t.newScreening.jdContentHelp}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              {/* N36: JD mẫu dùng lại bản có sẵn nên chỉ tin tự dán mới điền thông tin lúc tạo */}
              <JobPostingFields value={posting} onChange={setPosting} />
            </fieldset>
          )}
        </TabPanel>

        {submitting && (
          <p role="status" className="rounded-control bg-brand-50 px-3 py-2.5 text-sm text-ink-soft">
            {t.matchDialog.progressJd}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

/** Tin tuyển dụng của recruiter (U6g): số liệu, lọc, thẻ JD, ứng viên, đóng/mở tuyển, mở screening. */
export const JobOpeningsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { t, lang } = useLanguageStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('ALL');
  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [applicantsJd, setApplicantsJd] = useState<JdResponse | null>(null);
  const [weightsJd, setWeightsJd] = useState<JdResponse | null>(null);
  const [deleteJd, setDeleteJd] = useState<JdResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [closingJd, setClosingJd] = useState<JdResponse | null>(null);
  const [create, setCreate] = useState({ open: false, nonce: 0 });
  const [editing, setEditing] = useState<{ jd: JdResponse; justCreated: boolean } | null>(null);

  const jdsQuery = useQuery({ queryKey: JDS_KEY, queryFn: () => jdService.getMyJobDescriptions() });
  const jds = useMemo(() => jdsQuery.data ?? [], [jdsQuery.data]);

  const filteredJds = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return jds.filter((jd) => {
      if (q && !jd.title.toLowerCase().includes(q) && !jd.rawText.toLowerCase().includes(q)) return false;
      if (sourceFilter === 'SAMPLE') return jd.sourceType === 'SAMPLE';
      if (sourceFilter === 'CUSTOM') return jd.sourceType !== 'SAMPLE';
      return true;
    });
  }, [jds, searchQuery, sourceFilter]);

  const openCount = jds.filter((jd) => jd.status !== 'CLOSED').length;
  const totalApplicants = jds.reduce((sum, jd) => sum + (jd.applicationsCount || 0), 0);
  const sampleCount = jds.filter((jd) => jd.sourceType === 'SAMPLE').length;


  const openCreate = () => setCreate((c) => ({ open: true, nonce: c.nonce + 1 }));

  const handleCreated = (jd: JdResponse) => {
    setCreate((c) => ({ ...c, open: false }));
    queryClient.setQueryData<JdResponse[]>(JDS_KEY, (prev) => [jd, ...(prev ?? [])]);
    queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
    // N36: AI đọc được địa điểm / hình thức mà ô còn trống → mở hộp sửa để người dùng chọn có dùng gợi ý không
    const suggestLocation = !jd.posting?.location && jd.parsedData?.location?.trim();
    const suggestMode = !jd.posting?.workMode && toWorkMode(jd.parsedData?.workMode);
    if (jd.sourceType !== 'SAMPLE' && (suggestLocation || suggestMode)) {
      setEditing({ jd, justCreated: true });
    } else {
      toast.success(t.jobOpenings.created);
    }
  };

  const handleSaved = (updated: JdResponse) => {
    queryClient.setQueryData<JdResponse[]>(JDS_KEY, (prev) => prev?.map((j) => (j.id === updated.id ? { ...j, ...updated } : j)));
    queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
  };

  const confirmDelete = async () => {
    if (!deleteJd) return;
    const target = deleteJd;
    setIsDeleting(true);
    try {
      await jdService.deleteJobDescription(target.id);
      setDeleteJd(null);
      queryClient.setQueryData<JdResponse[]>(JDS_KEY, (prev) => prev?.filter((j) => j.id !== target.id));
      queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
      toast.success(t.jobOpenings.deleted);
    } catch (err: unknown) {
      // Đóng hộp xác nhận trước để toast lỗi không bị nền tối che
      setDeleteJd(null);
      toast.error(apiMessage(err) || t.jobOpenings.deleteFailed);
    } finally {
      setIsDeleting(false);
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
      queryClient.setQueryData<JdResponse[]>(JDS_KEY, (prev) =>
        prev?.map((item) => (item.id === jd.id ? { ...item, status: nextStatus } : item)),
      );
      queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
      toast.success(t.exploreJobsPage.statusUpdated);
    } catch (err: unknown) {
      toast.error(apiMessage(err) || t.exploreJobsPage.statusUpdateFailed);
    } finally {
      setTogglingId(null);
    }
  };

  const loading = jdsQuery.isLoading;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.jobsPage.pageTitle}
        description={t.jobsPage.pageSubtitle}
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className={cn('size-4', jdsQuery.isFetching && 'animate-spin')} aria-hidden="true" />}
              onClick={() => jdsQuery.refetch()}
              disabled={jdsQuery.isFetching}
            >
              {t.jobsPage.refreshList}
            </Button>
            <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={openCreate}>
              {t.jobsPage.createNewJd}
            </Button>
          </>
        }
      />

      {/* N29: tin hiện tên công ty từ hồ sơ; chưa điền thì nhắc */}
      {!user?.company?.trim() && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-control border border-warning-700/30 bg-warning-50 px-4 py-2.5 text-sm text-ink">
          {t.jobOpenings.companyMissing}
          <Link to="/settings" className="font-semibold text-brand-700 hover:underline">
            {t.jobOpenings.companyMissingAction}
          </Link>
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Kpi label={t.jobOpenings.kpiOpen} value={`${openCount}/${jds.length}`} loading={loading} />
        <Kpi label={t.jobOpenings.kpiApplicants} value={totalApplicants} loading={loading} />
        <Kpi label={t.jobsPage.sampleJdCount} value={sampleCount} loading={loading} />
      </div>

      <Card role="search" aria-label={t.jobOpenings.filtersLabel} className="flex flex-col gap-3 p-4 md:flex-row md:items-end">
        <Input
          label={t.matchHistoryPage.searchLabel}
          containerClassName="flex-1"
          leftIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t.jobsPage.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Tabs
          items={[
            { id: 'ALL', label: t.common.all, count: jds.length },
            { id: 'CUSTOM', label: t.jobsPage.customBadge, count: jds.length - sampleCount },
            { id: 'SAMPLE', label: t.jobsPage.sampleBadge, count: sampleCount },
          ]}
          value={sourceFilter}
          onChange={setSourceFilter}
          ariaLabel={t.jobOpenings.sourceLabel}
          idPrefix="jd-source"
        />
      </Card>

      <TabPanel tab={sourceFilter} idPrefix="jd-source">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : jdsQuery.isError ? (
          <EmptyState
            icon={<Briefcase className="size-6" />}
            title={t.jobOpenings.loadFailed}
            action={
              <Button variant="secondary" onClick={() => jdsQuery.refetch()}>
                {t.jobsPage.refreshList}
              </Button>
            }
          />
        ) : filteredJds.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="size-6" />}
            title={jds.length === 0 ? t.jobsPage.noJobsYet : t.jobsPage.noMatchingJobs}
            description={jds.length === 0 ? t.jobsPage.noJobsYetDesc : t.jobsPage.noMatchingJobsDesc}
            action={
              jds.length === 0 ? (
                <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={openCreate}>
                  {t.jobsPage.createNewJd}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredJds.map((jd) => {
              const { required, preferred } = jdSkills(jd);
              const isClosed = jd.status === 'CLOSED';
              return (
                <li key={jd.id}>
                  <Card className="flex h-full flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-ink">
                          <button type="button" className="cursor-pointer text-left hover:underline" onClick={() => setViewJdId(jd.id)}>
                            {jd.title}
                          </button>
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                          {t.exploreJobsPage.postedOn.replace('{date}', new Date(jd.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US'))}
                        </p>
                        <JobPostingMeta jd={jd} className="mt-3" />
                      </div>
                      <div className="flex shrink-0 items-start gap-1.5">
                        <div className="flex flex-col items-end gap-1.5">
                          <Badge tone={isClosed ? 'neutral' : 'success'} dot={!isClosed}>
                            {isClosed ? t.jobsPage.statusClosed : t.jobsPage.statusOpen}
                          </Badge>
                          {jd.expired && !isClosed && <Badge tone="danger">{t.jobPosting.expired}</Badge>}
                          <Badge tone={jd.sourceType === 'SAMPLE' ? 'info' : 'brand'}>
                            {jd.sourceType === 'SAMPLE' ? t.jobsPage.sampleBadge : t.jobsPage.customBadge}
                          </Badge>
                        </div>
                        <IconButton
                          size="sm"
                          label={t.jobOpenings.deleteLabel.replace('{title}', jd.title)}
                          icon={<Trash2 className="size-4" aria-hidden="true" />}
                          className="hover:bg-danger-50 hover:text-danger-700"
                          onClick={() => setDeleteJd(jd)}
                        />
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

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-t border-line pt-4">
                      <div className="flex flex-wrap items-center gap-1">
                      <Button variant="ghost" size="sm" leftIcon={<Eye className="size-4" aria-hidden="true" />} onClick={() => setViewJdId(jd.id)}>
                        {t.jobsPage.viewDetails}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Users className="size-4" aria-hidden="true" />}
                        onClick={() => setApplicantsJd(jd)}
                      >
                        {t.jobsPage.viewApplicants} ({jd.applicationsCount || 0})
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Pencil className="size-4" aria-hidden="true" />}
                        onClick={() => setEditing({ jd, justCreated: false })}
                      >
                        {t.jobPosting.edit}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<SlidersHorizontal className="size-4" aria-hidden="true" />}
                        onClick={() => setWeightsJd(jd)}
                      >
                        {jd.weights ? t.jdWeights.custom : t.jdWeights.button}
                      </Button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" loading={togglingId === jd.id} onClick={() => toggleStatus(jd)}>
                          {isClosed ? t.exploreJobsPage.reopenHiring : t.exploreJobsPage.closeHiring}
                        </Button>
                        <Button
                          size="sm"
                          leftIcon={<Rocket className="size-4" aria-hidden="true" />}
                          onClick={() => navigate(`/screenings/new?jdId=${jd.id}`)}
                        >
                          {t.jobsPage.startScreening}
                        </Button>
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </TabPanel>

      <ConfirmDialog
        open={deleteJd !== null}
        onClose={() => setDeleteJd(null)}
        onConfirm={confirmDelete}
        title={t.jobsPage.deleteJdTitle}
        message={t.jobsPage.deleteJdMessage}
        confirmLabel={t.jobsPage.deleteJdConfirm}
        danger
        loading={isDeleting}
      />

      <JobDescriptionModal isOpen={viewJdId !== null} onClose={() => setViewJdId(null)} jdId={viewJdId} />

      <JdApplicantsModal isOpen={applicantsJd !== null} onClose={() => setApplicantsJd(null)} jd={applicantsJd} />
      <JdWeightsModal
        jd={weightsJd}
        onClose={() => setWeightsJd(null)}
        onSaved={(updated) => queryClient.setQueryData<JdResponse[]>(JDS_KEY, (prev) => prev?.map((j) => (j.id === updated.id ? { ...j, ...updated } : j)))}
      />

      <EditJobDialog jd={editing?.jd ?? null} justCreated={editing?.justCreated} onClose={() => setEditing(null)} onSaved={handleSaved} />
      <CreateJdDialog key={create.nonce} open={create.open} onClose={() => setCreate((c) => ({ ...c, open: false }))} onCreated={handleCreated} />
      <CloseJobDialog
        jd={closingJd}
        onClose={() => setClosingJd(null)}
        onClosed={(updated) => {
          queryClient.setQueryData<JdResponse[]>(JDS_KEY, (prev) => prev?.map((item) => (item.id === updated.id ? { ...item, status: 'CLOSED' } : item)));
          queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
          queryClient.invalidateQueries({ queryKey: ['jds', 'mine'] });
          toast.success(t.closeJob.closed);
        }}
      />
    </div>
  );
};

export default JobOpeningsPage;
