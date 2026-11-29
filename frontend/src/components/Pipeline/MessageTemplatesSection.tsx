import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { messageTemplateService } from '../../services';
import type { MessageTemplate, MessageTemplateKind } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Card, CardBody, CardHeader, ConfirmDialog, IconButton, Input, Select, Skeleton, Textarea } from '../../ui';
import { MESSAGE_TEMPLATES_KEY } from './pipelineUtils';

const KINDS: MessageTemplateKind[] = ['INTERVIEW', 'OFFER', 'REJECTION'];
type Draft = { id: number | null; kind: MessageTemplateKind; name: string; body: string };

/** N38 (G142): mục "Mẫu tin nhắn" trong Cài đặt (recruiter): thêm, sửa, xóa mẫu. */
export const MessageTemplatesSection: React.FC = () => {
  const { t } = useLanguageStore();
  const tm = t.messageTemplates;
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: MESSAGE_TEMPLATES_KEY, queryFn: () => messageTemplateService.list() });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [deleting, setDeleting] = useState<MessageTemplate | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError(false);
    try {
      const body = { kind: draft.kind, name: draft.name.trim(), body: draft.body.trim() };
      if (draft.id == null) await messageTemplateService.create(body);
      else await messageTemplateService.update(draft.id, body);
      await queryClient.invalidateQueries({ queryKey: MESSAGE_TEMPLATES_KEY });
      setDraft(null);
      toast.success(tm.saved);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await messageTemplateService.remove(deleting.id);
      await queryClient.invalidateQueries({ queryKey: MESSAGE_TEMPLATES_KEY });
      setDeleting(null);
      toast.success(tm.deleted);
    } catch {
      setDeleting(null);
      toast.error(tm.failed);
    } finally {
      setDeleteBusy(false);
    }
  };

  const templates = query.data ?? [];

  return (
    <Card>
      <CardHeader
        title={tm.title}
        description={tm.description}
        actions={
          !draft && (
            <Button leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => setDraft({ id: null, kind: 'INTERVIEW', name: '', body: '' })}>
              {tm.add}
            </Button>
          )
        }
      />
      <CardBody className="flex flex-col gap-4 py-5">
        {draft && (
          <form onSubmit={save} className="flex flex-col gap-3 rounded-card border border-line p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label={tm.kind}
                value={draft.kind}
                onChange={(e) => setDraft({ ...draft, kind: e.target.value as MessageTemplateKind })}
                options={KINDS.map((k) => ({ value: k, label: tm.kinds[k] }))}
              />
              <Input label={tm.name} required maxLength={100} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <Textarea
              label={tm.body}
              required
              rows={6}
              maxLength={5000}
              hint={tm.placeholdersHint}
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            />
            {error && (
              <p role="alert" className="text-sm text-danger-600">
                {tm.failed}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>
                {t.ui.cancel}
              </Button>
              <Button type="submit" loading={saving}>
                {tm.save}
              </Button>
            </div>
          </form>
        )}

        {query.isLoading ? (
          <Skeleton className="h-20" />
        ) : query.isError ? (
          <p className="text-sm text-danger-600">{tm.loadFailed}</p>
        ) : templates.length === 0 ? (
          <p className="text-sm text-muted">{tm.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {templates.map((m) => (
              <li key={m.id} className="flex items-start gap-3 rounded-control border border-line p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {m.name} <span className="font-normal text-muted">· {tm.kinds[m.kind]}</span>
                  </p>
                  <p className="line-clamp-2 whitespace-pre-line text-sm text-ink-soft">{m.body}</p>
                </div>
                <IconButton
                  size="sm"
                  label={`${tm.edit}: ${m.name}`}
                  icon={<Pencil className="size-4" aria-hidden="true" />}
                  onClick={() => setDraft({ id: m.id, kind: m.kind, name: m.name, body: m.body })}
                />
                <IconButton
                  size="sm"
                  label={`${tm.delete}: ${m.name}`}
                  icon={<Trash2 className="size-4" aria-hidden="true" />}
                  className="hover:bg-danger-50 hover:text-danger-700"
                  onClick={() => setDeleting(m)}
                />
              </li>
            ))}
          </ul>
        )}
      </CardBody>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => !deleteBusy && setDeleting(null)}
        onConfirm={confirmDelete}
        title={tm.deleteTitle}
        message={tm.deleteMessage.replace('{name}', deleting?.name ?? '')}
        confirmLabel={tm.delete}
        danger
        loading={deleteBusy}
      />
    </Card>
  );
};

export default MessageTemplatesSection;
