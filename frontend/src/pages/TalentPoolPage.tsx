import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Clock, Eye, FileCheck2, GraduationCap, Mail, RefreshCw, Sparkles, Trash2, UploadCloud, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, screeningService } from '../services';
import type { ResumeResponse } from '../types';
import { LoadMoreButton } from '../common';
import { BulkResumeUploadModal, ParsedResumeModal } from '../components/Resume';
import { useAuthStore, useLanguageStore } from '../store';
import { avatarSrc, formatYearsExperience } from '../utils';
import {
  Avatar,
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
  Tabs,
} from '../ui';

const POPULAR_SKILLS = ['Java', 'Spring Boot', 'React', 'TypeScript', 'Python', 'Docker', 'Redis', 'SQL', 'Node.js', 'AWS'];

/** Số CV mỗi lần tải (backend giới hạn tối đa 100). */
const TALENT_PAGE_SIZE = 30;

type ExpFilter = 'ALL' | 'FRESHER' | 'MID' | 'SENIOR';

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? (err as Error).message ?? '';

const skillsOf = (r: ResumeResponse) => {
  const s = r.parsedData?.skills;
  return [...(s?.languages ?? []), ...(s?.frameworks ?? []), ...(s?.databases ?? []), ...(s?.cloud ?? []), ...(s?.tools ?? [])];
};

function Kpi({ label, value, hint, loading }: { label: string; value: React.ReactNode; hint?: string; loading: boolean }) {
  return (
    <Card className="flex flex-col gap-1.5 px-5 py-4">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {loading ? <Skeleton className="h-8 w-16" /> : <span className="text-3xl font-extrabold tabular-nums text-ink">{value}</span>}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </Card>
  );
}

/**
 * Thêm các ứng viên đã chọn vào một phiên lọc hồ sơ (U6k). Lỗi hiện trong hộp thoại;
 * xong thì đóng rồi trang mới toast (kèm nút mở phiên). Trang gọi đặt `key`.
 */
function AddToScreeningDialog({ open, count, onClose, onSubmit }: {
  open: boolean;
  count: number;
  onClose: () => void;
  onSubmit: (screeningId: number) => Promise<string | null>;
}) {
  const { t } = useLanguageStore();
  const [picked, setPicked] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['screenings', 'mine'],
    queryFn: () => screeningService.getMyScreenings(1, 100),
    enabled: open,
  });
  const screenings = query.data?.items ?? [];
  const selected = picked ?? screenings[0]?.id ?? null;

  const close = () => {
    if (!submitting) onClose();
  };

  const submit = async () => {
    if (selected === null) return;
    setSubmitting(true);
    setError(null);
    const err = await onSubmit(selected);
    if (err) {
      setError(err);
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      closeOnBackdrop={!submitting}
      title={t.talentPoolUi.addTitle}
      description={t.talentPoolUi.addLead.replace('{count}', String(count))}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={submitting}>
            {t.common.cancel}
          </Button>
          <Button onClick={submit} loading={submitting} disabled={selected === null} leftIcon={<Sparkles className="size-4" aria-hidden="true" />}>
            {t.importTalent.importBtn}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}
        {query.isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)
        ) : screenings.length === 0 ? (
          <p className="text-sm text-muted">{t.talentPoolUi.noScreenings}</p>
        ) : (
          <fieldset disabled={submitting}>
            <legend className="sr-only">{t.talentPoolUi.addTitle}</legend>
            <ul className="flex flex-col gap-2">
              {screenings.map((s) => (
                <li key={s.id}>
                  <label
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-card border px-3.5 py-3 transition-colors',
                      selected === s.id ? 'border-brand-600 bg-brand-50' : 'border-line hover:border-brand-300',
                    )}
                  >
                    <input
                      type="radio"
                      name="add-to-screening"
                      className="mt-1 size-4 accent-brand-700"
                      checked={selected === s.id}
                      onChange={() => setPicked(s.id)}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{s.name}</span>
                      <span className="flex items-center gap-1.5 truncate text-xs text-muted">
                        <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
                        {s.jdTitle}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
      </div>
    </Modal>
  );
}

/** Kho ứng viên của recruiter (U6k): tìm ngữ nghĩa, lọc kỹ năng/kinh nghiệm, chọn nhiều để thêm vào phiên hoặc xóa. */
export const TalentPoolPage: React.FC = () => {
  const { t, lang } = useLanguageStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  // F21: kho gồm cả CV ứng viên đã ứng tuyển vào JD của mình; CV đó thuộc về ứng viên nên recruiter không được xóa
  const canDelete = (r: ResumeResponse) => user?.role === 'ADMIN' || r.ownerId === user?.id;

  const [aiQuery, setAiQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [expFilter, setExpFilter] = useState<ExpFilter>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const [viewing, setViewing] = useState<ResumeResponse | null>(null);
  const [deleteIds, setDeleteIds] = useState<number[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [upload, setUpload] = useState({ open: false, nonce: 0 });
  const [addDialog, setAddDialog] = useState({ open: false, nonce: 0 });

  // G35: kho ứng viên phân trang ở backend
  const poolKey = ['talentPool', activeQuery, selectedSkill];
  const poolQuery = useInfiniteQuery({
    queryKey: poolKey,
    queryFn: ({ pageParam }) =>
      resumeService.getTalentPool({
        query: activeQuery || undefined,
        skill: selectedSkill || undefined,
        page: pageParam,
        size: TALENT_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.totalElements ? pages.length + 1 : undefined;
    },
  });
  const candidates = useMemo(() => poolQuery.data?.pages.flatMap((p) => p.items) ?? [], [poolQuery.data]);
  const total = poolQuery.data?.pages.at(-1)?.totalElements ?? 0;

  // Lọc kinh nghiệm trên các CV đã tải
  const displayed = useMemo(
    () =>
      candidates.filter((c) => {
        const exp = c.parsedData?.totalYearsExperience ?? 0;
        if (expFilter === 'FRESHER') return exp < 1;
        if (expFilter === 'MID') return exp >= 1 && exp < 3;
        if (expFilter === 'SENIOR') return exp >= 3;
        return true;
      }),
    [candidates, expFilter],
  );

  const exps = candidates.map((c) => c.parsedData?.totalYearsExperience).filter((e): e is number => e != null);
  const avgExp = exps.length ? Math.round((exps.reduce((a, b) => a + b, 0) / exps.length) * 10) / 10 : 0;
  const seniors = exps.filter((e) => e >= 3).length;
  const loadedHint = t.talentPoolUi.loadedScope.replace('{n}', String(candidates.length));
  const hasFilters = activeQuery !== '' || selectedSkill !== null || expFilter !== 'ALL';
  const deletableSelected = candidates.filter((c) => selectedIds.has(c.id) && canDelete(c)).map((c) => c.id);

  const toggleSelect = (id: number) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const clearFilters = () => {
    setAiQuery('');
    setActiveQuery('');
    setSelectedSkill(null);
    setExpFilter('ALL');
  };

  const confirmDelete = async () => {
    if (!deleteIds) return;
    const ids = deleteIds;
    setDeleting(true);
    const results = await Promise.allSettled(ids.map((id) => resumeService.deleteResume(id)));
    const failed = results.filter((r) => r.status === 'rejected');
    const removed = ids.filter((_, i) => results[i].status === 'fulfilled');
    // Đóng hộp xác nhận trước để toast không bị nền tối che
    setDeleteIds(null);
    setDeleting(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      removed.forEach((id) => next.delete(id));
      return next;
    });
    queryClient.invalidateQueries({ queryKey: ['talentPool'] });
    if (failed.length === 0) {
      toast.success(t.talentPoolUi.deleted.replace('{count}', String(removed.length)));
    } else {
      toast.error(apiMessage((failed[0] as PromiseRejectedResult).reason) || t.talentPoolUi.deleteFailed.replace('{count}', String(failed.length)));
    }
  };

  const addToScreening = async (screeningId: number): Promise<string | null> => {
    try {
      const ids = Array.from(selectedIds);
      const res = await screeningService.importResumes(screeningId, ids);
      // F22: báo đúng số CV backend nhận; không nhận CV nào thì báo lỗi ngay trong hộp thoại
      if (res.acceptedFiles === 0) return t.importTalent.noneAccepted;
      setAddDialog((d) => ({ ...d, open: false }));
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ['screenings'] });
      if (res.failedFiles > 0) toast.warning(t.importTalent.someRejected.replace('{count}', String(res.failedFiles)));
      toast.success(t.talentPoolUi.added.replace('{count}', String(res.acceptedFiles)), {
        action: { label: t.talentPoolUi.viewScreening, onClick: () => navigate(`/screenings/${screeningId}`) },
      });
      return null;
    } catch (err: unknown) {
      return apiMessage(err) || t.candidateDrawer.importFailed;
    }
  };

  return (
    <div className={cn('flex flex-col gap-6', selectedIds.size > 0 && 'pb-24')}>
      <PageHeader
        title={t.talentPoolPage.pageTitle}
        description={t.talentPoolPage.pageSubtitle}
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className={cn('size-4', poolQuery.isFetching && 'animate-spin')} aria-hidden="true" />}
              onClick={() => poolQuery.refetch()}
              disabled={poolQuery.isFetching}
            >
              {t.talentPoolPage.refresh}
            </Button>
            <Button leftIcon={<UploadCloud className="size-4" aria-hidden="true" />} onClick={() => setUpload((u) => ({ open: true, nonce: u.nonce + 1 }))}>
              {t.bulkUpload.openButton}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Kpi label={t.talentPoolPage.totalTalents} value={total} loading={poolQuery.isLoading} />
        <Kpi label={t.talentPoolPage.avgExperience} value={`${avgExp} ${t.common.years}`} hint={loadedHint} loading={poolQuery.isLoading} />
        <Kpi label={t.talentPoolUi.kpiSenior} value={seniors} hint={loadedHint} loading={poolQuery.isLoading} />
      </div>

      <Card className="flex flex-col gap-4 p-4">
        <form
          role="search"
          aria-label={t.talentPoolUi.searchLabel}
          onSubmit={(e) => {
            e.preventDefault();
            setActiveQuery(aiQuery.trim());
          }}
          className="flex flex-col gap-3 md:flex-row md:items-end"
        >
          <Input
            label={t.talentPoolUi.searchLabel}
            containerClassName="flex-1"
            leftIcon={<Sparkles className="size-4" aria-hidden="true" />}
            placeholder={t.talentPoolPage.semanticSearchPlaceholder}
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" leftIcon={<Sparkles className="size-4" aria-hidden="true" />}>
              {t.talentPoolPage.aiSearchBtn}
            </Button>
            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters}>
                {t.talentPoolPage.clearSearch}
              </Button>
            )}
          </div>
        </form>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-muted" id="skill-filter-label">
            {t.talentPoolUi.skillFilter}
          </span>
          <ul aria-labelledby="skill-filter-label" className="flex flex-wrap gap-1.5">
            {POPULAR_SKILLS.map((skill) => {
              const on = selectedSkill?.toLowerCase() === skill.toLowerCase();
              return (
                <li key={skill}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSelectedSkill(on ? null : skill)}
                    className={cn(
                      'h-8 cursor-pointer rounded-full border px-3 text-sm font-semibold transition-colors',
                      on ? 'border-brand-700 bg-brand-700 text-white' : 'border-line-strong bg-surface text-ink-soft hover:bg-brand-50',
                    )}
                  >
                    {skill}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <Tabs<ExpFilter>
          items={[
            { id: 'ALL', label: t.talentPoolPage.allExperience },
            { id: 'FRESHER', label: t.talentPoolPage.fresherOnly },
            { id: 'MID', label: t.talentPoolPage.midLevel },
            { id: 'SENIOR', label: t.talentPoolPage.seniorLevel },
          ]}
          value={expFilter}
          onChange={setExpFilter}
          ariaLabel={t.candidateDrawer.expFilter}
          idPrefix="talent-exp"
        />
      </Card>

      {activeQuery && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-control bg-brand-50 px-4 py-2.5 text-sm text-ink-soft">
          <Sparkles className="size-4 text-brand-700" aria-hidden="true" />
          {t.talentPoolUi.searchSummary.replace('{query}', activeQuery).replace('{count}', String(displayed.length))}
        </p>
      )}

      {poolQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : poolQuery.isError ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={t.talentPoolUi.loadFailed}
          action={
            <Button variant="secondary" onClick={() => poolQuery.refetch()}>
              {t.talentPoolPage.refresh}
            </Button>
          }
        />
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={candidates.length === 0 && !hasFilters ? t.talentPoolPage.noTalentsFound : t.talentPoolUi.noMatches}
          description={candidates.length === 0 && !hasFilters ? t.talentPoolPage.noTalentsFoundDesc : t.talentPoolUi.noMatchesDesc}
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                {t.talentPoolPage.clearSearch}
              </Button>
            ) : (
              <Button leftIcon={<UploadCloud className="size-4" aria-hidden="true" />} onClick={() => setUpload((u) => ({ open: true, nonce: u.nonce + 1 }))}>
                {t.bulkUpload.openButton}
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayed.map((c) => {
            const p = c.parsedData;
            const name = p?.fullName || c.originalFilename;
            const skills = skillsOf(c);
            const selected = selectedIds.has(c.id);
            return (
              <li key={c.id}>
                <Card className={cn('flex h-full flex-col gap-4 p-5 transition-colors', selected ? 'border-brand-600 bg-brand-50' : 'hover:border-brand-300')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar name={p?.fullName} src={avatarSrc(c.ownerAvatarUrl)} />
                      <div className="min-w-0">
                        <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-ink">
                          <span className="truncate">{name}</span>
                          {!canDelete(c) && (
                            <Badge tone="info" title={t.talentPoolUi.appliedHint}>
                              {t.talentPoolUi.applied}
                            </Badge>
                          )}
                        </h2>
                        {p?.email && (
                          <p className="flex items-center gap-1 truncate text-xs text-muted">
                            <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{p.email}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0 cursor-pointer accent-brand-700"
                      checked={selected}
                      onChange={() => toggleSelect(c.id)}
                      aria-label={t.talentPoolUi.selectLabel.replace('{name}', name)}
                    />
                  </div>

                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <li className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {formatYearsExperience(p?.totalYearsExperience)} {t.common.years}
                    </li>
                    <li className="inline-flex items-center gap-1">
                      <GraduationCap className="size-3.5" aria-hidden="true" />
                      {p?.highestEducationLevel || t.common.notSpecified}
                    </li>
                  </ul>

                  <div className="flex flex-col gap-2">
                    <p className="text-xs font-semibold text-muted">
                      {t.talentPoolPage.topSkills} ({skills.length})
                    </p>
                    <ul className="flex flex-wrap gap-1.5">
                      {skills.slice(0, 6).map((s, i) => (
                        <li key={`${s}-${i}`}>
                          <Badge tone="brand">{s}</Badge>
                        </li>
                      ))}
                      {skills.length > 6 && (
                        <li>
                          <Badge>+{skills.length - 6}</Badge>
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4">
                    <time dateTime={c.createdAt} className="text-xs text-muted">
                      {new Date(c.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                    </time>
                    <div className="flex items-center gap-1">
                      {canDelete(c) && (
                        <IconButton
                          size="sm"
                          label={t.talentPoolUi.deleteLabel.replace('{name}', name)}
                          icon={<Trash2 className="size-4" aria-hidden="true" />}
                          className="hover:bg-danger-50 hover:text-danger-700"
                          onClick={() => setDeleteIds([c.id])}
                        />
                      )}
                      <Button variant="secondary" size="sm" leftIcon={<Eye className="size-4" aria-hidden="true" />} onClick={() => setViewing(c)}>
                        {t.talentPoolPage.viewFullResume}
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {candidates.length > 0 && (
        <LoadMoreButton
          shown={candidates.length}
          total={total}
          loading={poolQuery.isFetchingNextPage}
          onClick={() => poolQuery.fetchNextPage()}
        />
      )}

      {/* Thanh thao tác khi đã chọn ứng viên */}
      {selectedIds.size > 0 && (
        <div className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-2xl">
          <Card role="region" aria-label={t.talentPoolUi.selectionBar} className="flex flex-wrap items-center gap-3 px-4 py-3 shadow-popover">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink" aria-live="polite">
              <Badge tone="brand" className="tabular-nums">
                {selectedIds.size}
              </Badge>
              {t.talentPoolUi.selected}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button size="sm" leftIcon={<FileCheck2 className="size-4" aria-hidden="true" />} onClick={() => setAddDialog((d) => ({ open: true, nonce: d.nonce + 1 }))}>
                {t.talentPoolUi.addTitle}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="text-danger-700 hover:bg-danger-50"
                leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
                disabled={deletableSelected.length === 0}
                title={deletableSelected.length < selectedIds.size ? t.talentPoolUi.deleteOwnOnly : undefined}
                onClick={() => setDeleteIds(deletableSelected)}
              >
                {`${t.talentPoolUi.deleteSelected} (${deletableSelected.length})`}
              </Button>
              <IconButton size="sm" label={t.talentPoolUi.deselect} icon={<X className="size-4" aria-hidden="true" />} onClick={() => setSelectedIds(new Set())} />
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={deleteIds !== null}
        onClose={() => setDeleteIds(null)}
        onConfirm={confirmDelete}
        title={deleteIds && deleteIds.length > 1 ? t.talentPoolUi.deleteManyTitle.replace('{count}', String(deleteIds.length)) : t.resumes.deleteModalTitle}
        message={t.resumes.deleteModalMessage}
        confirmLabel={t.common.delete}
        danger
        loading={deleting}
      />

      <AddToScreeningDialog
        key={addDialog.nonce}
        open={addDialog.open}
        count={selectedIds.size}
        onClose={() => setAddDialog((d) => ({ ...d, open: false }))}
        onSubmit={addToScreening}
      />

      <ParsedResumeModal
        isOpen={viewing !== null}
        resume={viewing}
        onClose={() => setViewing(null)}
        onDelete={
          viewing && canDelete(viewing)
            ? (id) => {
                setViewing(null);
                setDeleteIds([id]);
              }
            : undefined
        }
      />

      {/* N13: tải nhiều CV vào kho, xong thì tải lại danh sách */}
      <BulkResumeUploadModal
        key={upload.nonce}
        isOpen={upload.open}
        onClose={() => setUpload((u) => ({ ...u, open: false }))}
        onFinished={(succeeded) => {
          if (succeeded > 0) queryClient.invalidateQueries({ queryKey: ['talentPool'] });
        }}
      />
    </div>
  );
};

export default TalentPoolPage;
