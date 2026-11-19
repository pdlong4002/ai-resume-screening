import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, DatabaseZap, ScrollText } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '../services';
import type { AuditAction } from '../types';
import { useLanguageStore } from '../store';
import { SkillDictionaryTab } from '../components/Admin';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  IconButton,
  PageHeader,
  Select,
  Skeleton,
  TabPanel,
  Table,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../ui';

type AdminTab = 'system' | 'skills' | 'audit';
const PAGE_SIZE = 20;
const ACTIONS: AuditAction[] = [
  'RESUME_UPLOADED',
  'RESUME_DELETED',
  'SCREENING_BATCH_UPLOADED',
  'SCREENING_DECISION_CHANGED',
  'SCREENING_EXPORTED',
  'SCREENING_DELETED',
  'SCREENING_BLIND_MODE_CHANGED',
  'VECTOR_REINDEX_STARTED',
  'JD_STATUS_CHANGED',
  'JD_DELETED',
  'MATCH_DELETED',
  'MATCH_SKILLS_CLAIMED',
  'SKILL_MERGED',
  'SKILL_DELETED',
];

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? (err as Error).message ?? '';

/** Hệ thống: index lại vector store (thay cho gọi API bằng tay qua Swagger). */
function SystemTab() {
  const { t } = useLanguageStore();
  const [confirming, setConfirming] = useState(false);
  const [running, setRunning] = useState(false);

  const reindex = async () => {
    setRunning(true);
    try {
      const res = await adminService.reindexVectorStore();
      setConfirming(false);
      toast.success(t.adminPage.reindexStarted.replace('{resumes}', String(res.resumes)).replace('{jds}', String(res.jds)));
    } catch (err: unknown) {
      setConfirming(false);
      toast.error(apiMessage(err) || t.adminPage.reindexFailed);
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <DatabaseZap className="size-4 text-brand-700" aria-hidden="true" />
            {t.adminPage.reindexTitle}
          </span>
        }
        description={t.adminPage.reindexLead}
      />
      <CardBody className="flex flex-col items-start gap-3">
        <ul className="list-disc pl-5 text-sm leading-relaxed text-ink-soft">
          <li>{t.adminPage.reindexWhen1}</li>
          <li>{t.adminPage.reindexWhen2}</li>
          <li>{t.adminPage.reindexWhen3}</li>
        </ul>
        <Button leftIcon={<DatabaseZap className="size-4" aria-hidden="true" />} onClick={() => setConfirming(true)}>
          {t.adminPage.reindexButton}
        </Button>
      </CardBody>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={reindex}
        title={t.adminPage.reindexConfirmTitle}
        message={t.adminPage.reindexConfirmMessage}
        confirmLabel={t.adminPage.reindexButton}
        loading={running}
      />
    </Card>
  );
}

/** Nhật ký hoạt động (bảng audit_logs), mới nhất trước, lọc theo loại hành động. */
function AuditTab() {
  const { t, lang } = useLanguageStore();
  const [action, setAction] = useState<AuditAction | ''>('');
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['admin', 'audit', action, page],
    queryFn: () => adminService.getAuditLogs({ action: action || undefined, page, size: PAGE_SIZE }),
  });
  const logs = query.data?.items ?? [];
  const totalPages = Math.max(query.data?.totalPages ?? 1, 1);
  const actionLabel = (a: AuditAction) => t.adminPage.actions[a] ?? a;
  const details = (meta: Record<string, unknown>) =>
    Object.entries(meta)
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
      .join(' · ');

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <ScrollText className="size-4 text-brand-700" aria-hidden="true" />
            {t.adminPage.auditTitle}
          </span>
        }
        description={t.adminPage.auditLead}
        actions={
          <Select
            label={t.adminPage.actionFilter}
            containerClassName="w-60"
            value={action}
            onChange={(e) => {
              setAction(e.target.value as AuditAction | '');
              setPage(1);
            }}
            options={[{ value: '', label: t.adminPage.allActions }, ...ACTIONS.map((a) => ({ value: a, label: actionLabel(a) }))]}
          />
        }
      />
      {query.isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : query.isError ? (
        <div className="p-4">
          <EmptyState icon={<ScrollText className="size-6" />} title={t.adminPage.auditFailed} />
        </div>
      ) : logs.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={<ScrollText className="size-6" />} title={t.adminPage.auditEmpty} />
        </div>
      ) : (
        <Table containerClassName="rounded-none border-0" className="min-w-[720px]">
          <caption className="sr-only">{t.adminPage.auditTitle}</caption>
          <THead>
            <tr>
              <TH>{t.adminPage.colTime}</TH>
              <TH>{t.adminPage.colActor}</TH>
              <TH>{t.adminPage.colAction}</TH>
              <TH>{t.adminPage.colTarget}</TH>
              <TH>{t.adminPage.colDetails}</TH>
            </tr>
          </THead>
          <TBody>
            {logs.map((log) => (
              <TR key={log.id}>
                <TD className="whitespace-nowrap text-xs text-muted tabular-nums">
                  <time dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}</time>
                </TD>
                <TD className="max-w-56 truncate">{log.actorEmail || t.adminPage.system}</TD>
                <TD className="font-semibold">{actionLabel(log.action)}</TD>
                <TD className="text-xs text-muted">
                  {log.entityType}
                  {log.entityId != null ? ` #${log.entityId}` : ''}
                </TD>
                <TD className="max-w-72 truncate text-xs text-muted" title={details(log.metadata)}>
                  {details(log.metadata) || '–'}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      {totalPages > 1 && (
        <nav aria-label={t.screeningTable.pagination} className="flex items-center justify-end gap-2 border-t border-line px-4 py-3 text-sm">
          <IconButton
            variant="secondary"
            size="sm"
            label={t.screeningTable.prevPage}
            icon={<ChevronLeft className="size-4" aria-hidden="true" />}
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          />
          <span className="font-semibold tabular-nums text-ink">
            {page} / {totalPages}
          </span>
          <IconButton
            variant="secondary"
            size="sm"
            label={t.screeningTable.nextPage}
            icon={<ChevronRight className="size-4" aria-hidden="true" />}
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          />
        </nav>
      )}
    </Card>
  );
}

/** Quản trị (N17, G101): chỉ ADMIN. */
export const AdminPage: React.FC = () => {
  const { t } = useLanguageStore();
  const [tab, setTab] = useState<AdminTab>('system');
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.adminPage.title} description={t.adminPage.lead} />
      <Tabs<AdminTab>
        items={[
          { id: 'system', label: t.adminPage.tabSystem },
          { id: 'skills', label: t.adminPage.tabSkills },
          { id: 'audit', label: t.adminPage.tabAudit },
        ]}
        value={tab}
        onChange={setTab}
        ariaLabel={t.adminPage.title}
        idPrefix="admin"
        className="self-start"
      />
      <TabPanel tab={tab} idPrefix="admin">
        {tab === 'system' ? <SystemTab /> : tab === 'skills' ? <SkillDictionaryTab /> : <AuditTab />}
      </TabPanel>
    </div>
  );
};

export default AdminPage;
