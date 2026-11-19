import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ChevronLeft, ChevronRight, GitMerge, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '../../services';
import type { AdminSkill } from '../../types';
import { useLanguageStore } from '../../store';
import { useDebounce } from '../../hooks';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  cn,
  Drawer,
  EmptyState,
  IconButton,
  Input,
  Skeleton,
  Table,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../../ui';

const PAGE_SIZE = 20;
const KEY = ['admin', 'skills'];

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? (err as Error).message ?? '';

/** Ô tìm skill khác (cho quan hệ "liên quan" và gộp); trả về skill được chọn. */
function SkillPicker({ excludeId, label, onPick, disabled }: {
  excludeId: number;
  label: string;
  onPick: (skill: AdminSkill) => void;
  disabled?: boolean;
}) {
  const { t } = useLanguageStore();
  const [q, setQ] = useState('');
  const debounced = useDebounce(q, 250);
  const results = useQuery({
    queryKey: [...KEY, 'picker', debounced],
    queryFn: () => adminService.searchSkills({ q: debounced, page: 1, size: 8 }),
    enabled: debounced.trim().length >= 1,
  });
  const options = (results.data?.items ?? []).filter((s) => s.id !== excludeId);

  return (
    <div className="flex flex-col gap-2">
      <Input
        label={label}
        leftIcon={<Search className="size-4" aria-hidden="true" />}
        placeholder={t.skillAdmin.pickerPlaceholder}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        disabled={disabled}
      />
      {debounced.trim() && (
        <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-control border border-line p-1">
          {options.length === 0 ? (
            <li className="px-2 py-1.5 text-sm text-muted">{results.isLoading ? t.common.loading : t.skillAdmin.noResults}</li>
          ) : (
            options.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onPick(s);
                    setQ('');
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-chip px-2 py-1.5 text-left text-sm hover:bg-brand-50"
                >
                  <span className="font-semibold text-ink">{s.canonicalName}</span>
                  <span className="text-xs text-muted">{s.category || '–'}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/** Sửa một skill: tên, nhóm, alias, skill liên quan, gộp vào skill khác, xóa. Lỗi hiện trong ngăn kéo. */
function SkillDrawer({ skill, onClose, onChanged }: { skill: AdminSkill; onClose: () => void; onChanged: (s: AdminSkill | null) => void }) {
  const { t } = useLanguageStore();
  const [current, setCurrent] = useState(skill);
  const [name, setName] = useState(skill.canonicalName);
  const [category, setCategory] = useState(skill.unmapped ? '' : skill.category ?? '');
  const [alias, setAlias] = useState('');
  const [mergeTarget, setMergeTarget] = useState<AdminSkill | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const used = current.resumeCount + current.jdCount;

  const run = async (action: () => Promise<AdminSkill | null>, ok: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await action();
      if (updated) setCurrent(updated);
      onChanged(updated);
      setNotice(ok);
      return updated;
    } catch (err: unknown) {
      setError(apiMessage(err) || t.skillAdmin.failed);
      return null;
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      size="md"
      title={current.canonicalName}
      description={t.skillAdmin.usage.replace('{cv}', String(current.resumeCount)).replace('{jd}', String(current.jdCount))}
    >
      <div className="flex flex-col gap-6">
        {(error || notice) && (
          <p role={error ? 'alert' : 'status'} className={cn('rounded-control px-3 py-2 text-sm', error ? 'bg-danger-50 text-danger-700' : 'bg-brand-50 text-ink-soft')}>
            {error || notice}
          </p>
        )}

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-ink">{t.skillAdmin.basics}</h3>
          {current.unmapped && <p className="text-sm text-warning-700">{t.skillAdmin.unmappedHint}</p>}
          <Input label={t.skillAdmin.name} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
          <Input
            label={t.skillAdmin.category}
            placeholder={t.skillAdmin.categoryPlaceholder}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={busy}
          />
          <Button
            className="self-start"
            loading={busy}
            disabled={!name.trim()}
            onClick={() =>
              run(
                () => adminService.updateSkill(current.id, { canonicalName: name.trim(), category: category.trim() || undefined }),
                current.unmapped && category.trim() ? t.skillAdmin.approved : t.skillAdmin.saved,
              )
            }
          >
            {current.unmapped ? t.skillAdmin.approve : t.skillAdmin.save}
          </Button>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-ink">{t.skillAdmin.aliases}</h3>
          <p className="text-xs text-muted">{t.skillAdmin.aliasesHint}</p>
          <ul className="flex flex-wrap gap-1.5">
            {current.aliases.length === 0 && <li className="text-sm text-muted">{t.skillAdmin.none}</li>}
            {current.aliases.map((a) => (
              <li key={a.id}>
                <Badge tone="neutral" className="pr-1">
                  {a.alias}
                  <button
                    type="button"
                    aria-label={`${t.skillAdmin.remove}: ${a.alias}`}
                    disabled={busy}
                    onClick={() => run(() => adminService.removeAlias(current.id, a.id), t.skillAdmin.saved)}
                    className="ml-0.5 inline-flex size-5 cursor-pointer items-center justify-center rounded-full hover:bg-brand-100"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              </li>
            ))}
          </ul>
          <form
            className="flex items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!alias.trim()) return;
              if (await run(() => adminService.addAlias(current.id, alias.trim()), t.skillAdmin.saved)) setAlias('');
            }}
          >
            <Input label={t.skillAdmin.newAlias} containerClassName="flex-1" value={alias} onChange={(e) => setAlias(e.target.value)} disabled={busy} />
            <Button type="submit" variant="secondary" leftIcon={<Plus className="size-4" aria-hidden="true" />} disabled={busy || !alias.trim()}>
              {t.skillAdmin.add}
            </Button>
          </form>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-ink">{t.skillAdmin.related}</h3>
          <p className="text-xs text-muted">{t.skillAdmin.relatedHint}</p>
          <ul className="flex flex-wrap gap-1.5">
            {current.related.length === 0 && <li className="text-sm text-muted">{t.skillAdmin.none}</li>}
            {current.related.map((r) => (
              <li key={r.id}>
                <Badge tone="info" className="pr-1">
                  {r.canonicalName}
                  <button
                    type="button"
                    aria-label={`${t.skillAdmin.remove}: ${r.canonicalName}`}
                    disabled={busy}
                    onClick={() => run(() => adminService.removeRelation(current.id, r.id), t.skillAdmin.saved)}
                    className="ml-0.5 inline-flex size-5 cursor-pointer items-center justify-center rounded-full hover:bg-info-700/10"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              </li>
            ))}
          </ul>
          <SkillPicker
            excludeId={current.id}
            label={t.skillAdmin.addRelated}
            disabled={busy}
            onPick={(s) => run(() => adminService.addRelation(current.id, s.id), t.skillAdmin.saved)}
          />
        </section>

        <section className="flex flex-col gap-3 rounded-card border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <GitMerge className="size-4 text-brand-700" aria-hidden="true" />
            {t.skillAdmin.mergeTitle}
          </h3>
          <p className="text-xs text-muted">{t.skillAdmin.mergeHint}</p>
          {mergeTarget ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-ink">
                {t.skillAdmin.mergeConfirm.replace('{from}', current.canonicalName).replace('{into}', mergeTarget.canonicalName)}
              </p>
              <div className="flex gap-2">
                <Button
                  loading={busy}
                  onClick={async () => {
                    const merged = await run(() => adminService.mergeSkill(current.id, mergeTarget.id), '');
                    if (merged) {
                      onClose();
                      toast.success(t.skillAdmin.merged.replace('{from}', current.canonicalName).replace('{into}', merged.canonicalName));
                    }
                  }}
                >
                  {t.skillAdmin.mergeButton}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => setMergeTarget(null)}>
                  {t.common.cancel}
                </Button>
              </div>
            </div>
          ) : (
            <SkillPicker excludeId={current.id} label={t.skillAdmin.mergeInto} disabled={busy} onPick={setMergeTarget} />
          )}
        </section>

        <Button
          variant="ghost"
          className="self-start text-danger-700 hover:bg-danger-50"
          leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
          disabled={busy || used > 0}
          title={used > 0 ? t.skillAdmin.deleteUsedHint : undefined}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await adminService.deleteSkill(current.id);
              onChanged(null);
              onClose();
              toast.success(t.skillAdmin.deleted.replace('{name}', current.canonicalName));
            } catch (err: unknown) {
              setError(apiMessage(err) || t.skillAdmin.failed);
              setBusy(false);
            }
          }}
        >
          {t.skillAdmin.delete}
        </Button>
        {used > 0 && <p className="-mt-4 text-xs text-muted">{t.skillAdmin.deleteUsedHint}</p>}
      </div>
    </Drawer>
  );
}

type Filter = 'queue' | 'all';

/** Từ điển skill (N6c, G43): hàng chờ duyệt skill "Unmapped" và toàn bộ từ điển. */
export function SkillDictionaryTab() {
  const { t } = useLanguageStore();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>('queue');
  const [q, setQ] = useState('');
  const debounced = useDebounce(q, 300);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminSkill | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const query = useQuery({
    queryKey: [...KEY, filter, debounced, page],
    queryFn: () => adminService.searchSkills({ q: debounced || undefined, unmapped: filter === 'queue', page, size: PAGE_SIZE }),
  });
  const queueCount = useQuery({
    queryKey: [...KEY, 'queueCount'],
    queryFn: () => adminService.searchSkills({ unmapped: true, page: 1, size: 1 }),
  });
  const skills = query.data?.items ?? [];
  const totalPages = Math.max(query.data?.totalPages ?? 1, 1);
  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await adminService.createSkill({ canonicalName: newName.trim() });
      setNewName('');
      refresh();
      setEditing(created);
    } catch (err: unknown) {
      toast.error(apiMessage(err) || t.skillAdmin.failed);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <BookOpen className="size-4 text-brand-700" aria-hidden="true" />
            {t.skillAdmin.title}
          </span>
        }
        description={t.skillAdmin.lead}
      />
      <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-end">
        <Tabs<Filter>
          items={[
            { id: 'queue', label: t.skillAdmin.queue, count: queueCount.data?.totalElements },
            { id: 'all', label: t.skillAdmin.all },
          ]}
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setPage(1);
          }}
          ariaLabel={t.skillAdmin.title}
          idPrefix="skill-filter"
        />
        <Input
          label={t.matchHistoryPage.searchLabel}
          containerClassName="flex-1"
          leftIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t.skillAdmin.searchPlaceholder}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <form onSubmit={create} className="flex items-end gap-2">
          <Input label={t.skillAdmin.newSkill} value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Button type="submit" variant="secondary" loading={creating} disabled={!newName.trim()} leftIcon={<Plus className="size-4" aria-hidden="true" />}>
            {t.skillAdmin.add}
          </Button>
        </form>
      </div>

      {filter === 'queue' && <p className="border-b border-line px-4 py-2.5 text-sm text-muted">{t.skillAdmin.queueHint}</p>}

      {query.isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : skills.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={<BookOpen className="size-6" />} title={filter === 'queue' ? t.skillAdmin.queueEmpty : t.skillAdmin.noResults} />
        </div>
      ) : (
        <Table containerClassName="rounded-none border-0" className="min-w-[640px]">
          <caption className="sr-only">{t.skillAdmin.title}</caption>
          <THead>
            <tr>
              <TH>{t.skillAdmin.name}</TH>
              <TH>{t.skillAdmin.category}</TH>
              <TH>{t.skillAdmin.aliases}</TH>
              <TH className="text-right">{t.skillAdmin.usageCol}</TH>
            </tr>
          </THead>
          <TBody>
            {skills.map((s) => (
              <TR key={s.id} className="cursor-pointer" onClick={() => setEditing(s)}>
                <TD>
                  <button type="button" className="cursor-pointer font-bold text-ink hover:underline" onClick={() => setEditing(s)}>
                    {s.canonicalName}
                  </button>
                </TD>
                <TD>{s.unmapped ? <Badge tone="warning">{t.skillAdmin.unmapped}</Badge> : <span className="text-sm text-ink-soft">{s.category || '–'}</span>}</TD>
                <TD className="max-w-72 truncate text-xs text-muted">{s.aliases.map((a) => a.alias).join(', ') || '–'}</TD>
                <TD className="text-right text-xs tabular-nums text-muted">
                  {t.skillAdmin.usage.replace('{cv}', String(s.resumeCount)).replace('{jd}', String(s.jdCount))}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {totalPages > 1 && (
        <nav aria-label={t.screeningTable.pagination} className="flex items-center justify-end gap-2 border-t border-line px-4 py-3 text-sm">
          <IconButton variant="secondary" size="sm" label={t.screeningTable.prevPage} icon={<ChevronLeft className="size-4" aria-hidden="true" />} disabled={page <= 1} onClick={() => setPage((p) => p - 1)} />
          <span className="font-semibold tabular-nums text-ink">
            {page} / {totalPages}
          </span>
          <IconButton variant="secondary" size="sm" label={t.screeningTable.nextPage} icon={<ChevronRight className="size-4" aria-hidden="true" />} disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} />
        </nav>
      )}

      {editing && <SkillDrawer key={editing.id} skill={editing} onClose={() => setEditing(null)} onChanged={() => refresh()} />}
    </Card>
  );
}

export default SkillDictionaryTab;
