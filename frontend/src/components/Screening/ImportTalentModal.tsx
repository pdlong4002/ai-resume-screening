import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, GraduationCap, Search, Sparkles, Users } from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, screeningService } from '../../services';
import { useLanguageStore } from '../../store';
import { avatarSrc, formatYearsExperience } from '../../utils';
import { Avatar, Badge, Button, cn, EmptyState, Input, Modal, Skeleton, Tabs } from '../../ui';

/** N18: cách thêm khác (ví dụ vào pipeline): trả số CV được nhận và số bị bỏ qua. */
export type TalentImporter = (resumeIds: number[]) => Promise<{ added: number; skipped: number }>;

interface ImportTalentModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Phiên lọc nhận CV (khi không truyền importer) */
  screeningId?: number;
  existingResumeIds: number[];
  onSuccess: (batchTaskId?: number | null) => void;
  /** N18: thay cho việc nhập vào phiên lọc */
  importer?: TalentImporter;
  title?: string;
  subtitle?: string;
  submitLabel?: string;
  successMessage?: (count: number) => string;
  noneMessage?: string;
  skippedMessage?: (count: number) => string;
}

type ExpFilter = 'ALL' | 'FRESHER' | 'MID' | 'SENIOR';

/**
 * Thêm ứng viên từ Kho ứng viên vào phiên lọc hồ sơ (U6j). Ứng viên đã có trong phiên bị khóa.
 * Lỗi hiện trong hộp thoại; import xong thì đóng rồi mới toast. Trang gọi đặt `key` để mở lại là trạng thái mới.
 */
export const ImportTalentModal: React.FC<ImportTalentModalProps> = ({
  isOpen,
  onClose,
  screeningId,
  existingResumeIds,
  onSuccess,
  importer,
  title,
  subtitle,
  submitLabel,
  successMessage,
  noneMessage,
  skippedMessage,
}) => {
  const { t } = useLanguageStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [expFilter, setExpFilter] = useState<ExpFilter>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tối đa 100 CV gần nhất (giới hạn page size của backend)
  const poolQuery = useQuery({
    queryKey: ['talentPool', 'import'],
    queryFn: () => resumeService.getTalentPool({ page: 1, size: 100 }),
    enabled: isOpen,
  });
  const candidates = useMemo(() => poolQuery.data?.items ?? [], [poolQuery.data]);
  const existingSet = useMemo(() => new Set(existingResumeIds), [existingResumeIds]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return candidates.filter((c) => {
      const exp = c.parsedData?.totalYearsExperience ?? 0;
      if (expFilter === 'FRESHER' && exp >= 1) return false;
      if (expFilter === 'MID' && (exp < 1 || exp >= 3)) return false;
      if (expFilter === 'SENIOR' && exp < 3) return false;
      if (!q) return true;
      const s = c.parsedData?.skills;
      const haystack = [
        c.parsedData?.fullName,
        c.parsedData?.email,
        c.originalFilename,
        ...(s?.languages ?? []),
        ...(s?.frameworks ?? []),
        ...(s?.databases ?? []),
        ...(s?.cloud ?? []),
        ...(s?.tools ?? []),
        ...(s?.other ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [candidates, searchQuery, expFilter]);

  const availableIds = filtered.filter((c) => !existingSet.has(c.id)).map((c) => c.id);
  const allSelected = availableIds.length > 0 && availableIds.every((id) => selectedIds.has(id));

  const toggle = (id: number) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      availableIds.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });

  const close = () => {
    if (!submitting) onClose();
  };

  const submit = async () => {
    if (selectedIds.size === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const ids = Array.from(selectedIds);
      if (importer) {
        // N18: thêm vào pipeline thay cho phiên lọc
        const result = await importer(ids);
        if (result.added === 0) {
          setError(noneMessage ?? t.importTalent.noneAccepted);
          setSubmitting(false);
          return;
        }
        onClose();
        onSuccess(null);
        toast.success(successMessage ? successMessage(result.added) : t.importTalent.importSuccess.replace('{count}', String(result.added)));
        if (result.skipped > 0 && skippedMessage) toast.warning(skippedMessage(result.skipped));
        return;
      }
      if (screeningId == null) return;
      const res = await screeningService.importResumes(screeningId, ids);
      // F22: báo đúng số CV backend nhận; không nhận CV nào thì báo lỗi ngay trong hộp thoại
      if (res.acceptedFiles === 0) {
        setError(t.importTalent.noneAccepted);
        setSubmitting(false);
        return;
      }
      onClose();
      onSuccess(res.batchTaskId);
      toast.success(t.importTalent.importSuccess.replace('{count}', String(res.acceptedFiles)));
      if (res.failedFiles > 0) toast.warning(t.importTalent.someRejected.replace('{count}', String(res.failedFiles)));
    } catch (err: unknown) {
      setError((err as Error).message || t.candidateDrawer.importFailed);
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={close}
      closeOnBackdrop={!submitting}
      size="xl"
      title={title ?? t.importTalent.modalTitle}
      description={subtitle ?? t.importTalent.modalSubtitle}
      footer={
        <>
          <span className="mr-auto text-sm text-muted" aria-live="polite">
            {selectedIds.size > 0 && t.importTalent.selectedCount.replace('{count}', String(selectedIds.size))}
          </span>
          <Button variant="secondary" onClick={close} disabled={submitting}>
            {t.common.cancel}
          </Button>
          <Button
            onClick={submit}
            loading={submitting}
            disabled={selectedIds.size === 0}
            leftIcon={<Sparkles className="size-4" aria-hidden="true" />}
          >
            {`${submitLabel ?? t.importTalent.importBtn} (${selectedIds.size})`}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <Input
            label={t.matchHistoryPage.searchLabel}
            containerClassName="flex-1"
            leftIcon={<Search className="size-4" aria-hidden="true" />}
            placeholder={t.importTalent.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Tabs<ExpFilter>
            items={[
              { id: 'ALL', label: t.talentPoolPage.allExperience },
              { id: 'FRESHER', label: t.candidateDrawer.expFresher },
              { id: 'MID', label: t.candidateDrawer.expMid },
              { id: 'SENIOR', label: t.candidateDrawer.expSenior },
            ]}
            value={expFilter}
            onChange={setExpFilter}
            ariaLabel={t.candidateDrawer.expFilter}
            idPrefix="import-exp"
          />
        </div>

        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            className="size-4 accent-brand-700"
            checked={allSelected}
            disabled={availableIds.length === 0}
            onChange={toggleAll}
          />
          {allSelected ? t.importTalent.deselectAll : t.importTalent.selectAll}
          <span className="font-normal text-muted">
            · {filtered.length} {t.talentPoolPage.candidatesCount}
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}

        {poolQuery.isLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Users className="size-6" />} title={t.importTalent.noMatchingCandidates} description={t.importTalent.emptyPoolTip} />
        ) : (
          <ul className="flex flex-col gap-2">
            {filtered.map((c) => {
              const added = existingSet.has(c.id);
              const checked = added || selectedIds.has(c.id);
              const p = c.parsedData;
              const name = p?.fullName || c.originalFilename.replace(/\.(pdf|docx)$/i, '');
              const skills = [...(p?.skills?.languages ?? []), ...(p?.skills?.frameworks ?? []), ...(p?.skills?.databases ?? [])].slice(0, 5);
              return (
                <li key={c.id}>
                  <label
                    className={cn(
                      'flex items-start gap-3 rounded-card border px-3.5 py-3 transition-colors',
                      added ? 'cursor-not-allowed border-line bg-surface-muted opacity-70' : 'cursor-pointer',
                      !added && (checked ? 'border-brand-600 bg-brand-50' : 'border-line hover:border-brand-300'),
                    )}
                  >
                    <input
                      type="checkbox"
                      className="mt-2.5 size-4 accent-brand-700"
                      checked={checked}
                      disabled={added || submitting}
                      onChange={() => toggle(c.id)}
                    />
                    <Avatar name={p?.fullName} src={avatarSrc(c.ownerAvatarUrl)} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-bold text-ink">{name}</span>
                        {added && (
                          <Badge tone="neutral">
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            {t.importTalent.alreadyInScreening}
                          </Badge>
                        )}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                        {p?.email && <span className="truncate">{p.email}</span>}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden="true" />
                          {formatYearsExperience(p?.totalYearsExperience)} {t.common.years}
                        </span>
                        {p?.highestEducationLevel && (
                          <span className="inline-flex items-center gap-1">
                            <GraduationCap className="size-3.5" aria-hidden="true" />
                            {p.highestEducationLevel}
                          </span>
                        )}
                      </span>
                      {skills.length > 0 && (
                        <span className="flex flex-wrap gap-1">
                          {skills.map((s) => (
                            <Badge key={s} tone="neutral">
                              {s}
                            </Badge>
                          ))}
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
};
