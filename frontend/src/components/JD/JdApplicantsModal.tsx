import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, ClipboardCheck, Clock, FileText, GraduationCap, Mail, Trash2, Users } from 'lucide-react';
import { jdService } from '../../services';
import type { JdResponse, JobApplicationResponse, JobApplicationStatus } from '../../types';
import { useLanguageStore } from '../../store';
import { Avatar, Badge, Button, ConfirmDialog, Drawer, EmptyState, IconButton, Select, Skeleton, type BadgeTone } from '../../ui';
import { ResumePdfPreviewModal } from '../Resume';
import { APPLICATION_STATUSES, avatarSrc } from '../../utils';
import { FitReportCard } from '../Match';

interface JdApplicantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  jd: JdResponse | null;
  onApplicationDeleted?: () => void;
}

const fitTone = (score: number): BadgeTone => (score >= 75 ? 'success' : score >= 50 ? 'warning' : 'danger');

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? (err as Error).message ?? '';

/**
 * Danh sách ứng viên của một tin tuyển dụng (U6g): ngăn kéo bên phải để vẫn thấy trang phía sau.
 * Xem CV (PDF + phân tích AI), mở Fit Report, xóa hồ sơ có hộp xác nhận.
 * Trong ngăn kéo đang mở không toast: lỗi hiện tại chỗ, xóa thành công thì hồ sơ biến khỏi danh sách.
 */
export const JdApplicantsModal: React.FC<JdApplicantsModalProps> = ({ isOpen, onClose, jd, onApplicationDeleted }) => {
  const { t, lang } = useLanguageStore();
  const queryClient = useQueryClient();

  const [previewApp, setPreviewApp] = useState<JobApplicationResponse | null>(null);
  const [deleteApp, setDeleteApp] = useState<JobApplicationResponse | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // N8: Fit Report đang mở (theo id hồ sơ ứng tuyển)
  const [openFitId, setOpenFitId] = useState<number | null>(null);
  // N5: hồ sơ đang lưu trạng thái + hồ sơ vừa lưu lỗi (báo ngay dưới ô chọn, không toast vì ngăn kéo đang mở)
  const [savingStatusId, setSavingStatusId] = useState<number | null>(null);
  const [statusErrorId, setStatusErrorId] = useState<number | null>(null);

  const key = ['applications', 'jd', jd?.id];
  const appsQuery = useQuery({
    queryKey: key,
    queryFn: () => jdService.getJdApplications(jd!.id) as Promise<JobApplicationResponse[]>,
    enabled: isOpen && jd !== null,
  });
  const applications = appsQuery.data ?? [];

  const confirmDelete = async () => {
    if (!deleteApp) return;
    setDeleting(true);
    setError(null);
    try {
      await jdService.deleteJobApplication(deleteApp.id);
      queryClient.setQueryData<JobApplicationResponse[]>(key, (prev) => prev?.filter((a) => a.id !== deleteApp.id));
      // Số ứng viên trên thẻ tin tuyển dụng
      queryClient.invalidateQueries({ queryKey: ['jds', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['jobs', 'explore'] });
      onApplicationDeleted?.();
    } catch (err: unknown) {
      setError(apiMessage(err) || t.jdApplicants.deleteFailed);
    } finally {
      setDeleting(false);
      setDeleteApp(null);
    }
  };

  const changeStatus = async (app: JobApplicationResponse, status: JobApplicationStatus) => {
    if (status === app.status) return;
    setSavingStatusId(app.id);
    setStatusErrorId(null);
    try {
      const updated = await jdService.updateApplicationStatus(app.id, status);
      queryClient.setQueryData<JobApplicationResponse[]>(key, (prev) =>
        prev?.map((a) => (a.id === app.id ? { ...a, status: updated.status } : a)),
      );
    } catch {
      setStatusErrorId(app.id);
    } finally {
      setSavingStatusId(null);
    }
  };

  const formatExperience = (years: number) =>
    years === 0 ? t.common.fresher : `${Math.round(years * 10) / 10} ${t.common.years}`;

  return (
    <>
      <Drawer
        open={isOpen && jd !== null}
        onClose={onClose}
        size="lg"
        title={t.exploreJobsPage.applicantsList}
        description={
          jd && (
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink-soft">{jd.title}</span>
              {!appsQuery.isLoading && (
                <Badge tone="brand">
                  {applications.length} {t.jobsPage.applicants}
                </Badge>
              )}
            </span>
          )
        }
        footer={
          <Button variant="secondary" onClick={onClose}>
            {t.ui.close}
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
              {error}
            </p>
          )}

          {appsQuery.isLoading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)
          ) : appsQuery.isError ? (
            <EmptyState
              icon={<Users className="size-6" />}
              title={t.jdApplicants.loadFailed}
              action={
                <Button variant="secondary" onClick={() => appsQuery.refetch()}>
                  {t.matchHistoryPage.retry}
                </Button>
              }
            />
          ) : applications.length === 0 ? (
            <EmptyState icon={<Users className="size-6" />} title={t.exploreJobsPage.noApplicants} />
          ) : (
            <ul className="flex flex-col gap-3">
              {applications.map((app) => {
                const name = app.candidateName || t.resumeView.candidateFallback;
                const fitOpen = openFitId === app.id;
                return (
                  <li key={app.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <Avatar name={app.candidateName} src={avatarSrc(app.candidateAvatarUrl)} />
                        <div className="min-w-0">
                          <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                            <span className="truncate">{name}</span>
                            {app.fit && (
                              <Badge tone={fitTone(app.fit.score)} title={t.fitReport.title}>
                                <span className="sr-only">{t.fitReport.title}: </span>
                                <span className="tabular-nums">{app.fit.score}</span>/100
                              </Badge>
                            )}
                          </h3>
                          {app.candidateEmail && (
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
                              <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{app.candidateEmail}</span>
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<FileText className="size-4" aria-hidden="true" />}
                          onClick={() => setPreviewApp(app)}
                        >
                          {t.jdApplicants.viewCv}
                        </Button>
                        <IconButton
                          size="sm"
                          label={t.jdApplicants.deleteLabel.replace('{name}', name)}
                          icon={<Trash2 className="size-4" aria-hidden="true" />}
                          className="hover:bg-danger-50 hover:text-danger-700"
                          onClick={() => setDeleteApp(app)}
                        />
                      </div>
                    </div>

                    {/* N5: bước trong pipeline; đổi là ứng viên nhận thông báo */}
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          aria-label={t.applicationPipeline.statusLabel.replace('{name}', name)}
                          aria-describedby={`app-status-hint-${app.id}`}
                          containerClassName="w-48"
                          value={app.status}
                          disabled={savingStatusId === app.id}
                          onChange={(e) => changeStatus(app, e.target.value as JobApplicationStatus)}
                          options={APPLICATION_STATUSES.map((s) => ({ value: s, label: t.applicationsPage.status[s] }))}
                        />
                        {savingStatusId === app.id && (
                          <span role="status" className="text-xs text-muted">
                            {t.applicationPipeline.saving}
                          </span>
                        )}
                      </div>
                      <p id={`app-status-hint-${app.id}`} className="text-xs text-muted">
                        {t.applicationPipeline.notifyHint}
                      </p>
                      {statusErrorId === app.id && (
                        <p role="alert" className="text-xs text-danger-700">
                          {t.applicationPipeline.saveFailed}
                        </p>
                      )}
                    </div>

                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      {app.resumeExperienceYears != null && (
                        <li className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden="true" />
                          {formatExperience(app.resumeExperienceYears)}
                        </li>
                      )}
                      {app.resumeEducationLevel && (
                        <li className="inline-flex items-center gap-1">
                          <GraduationCap className="size-3.5" aria-hidden="true" />
                          {app.resumeEducationLevel}
                        </li>
                      )}
                      <li className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5" aria-hidden="true" />
                        <time dateTime={app.createdAt}>
                          {new Date(app.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                        </time>
                      </li>
                    </ul>

                    {app.note && (
                      <blockquote className="rounded-control bg-surface-muted px-3 py-2 text-sm italic text-ink-soft">
                        {app.note}
                      </blockquote>
                    )}

                    {app.resumeSkills && app.resumeSkills.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {app.resumeSkills.slice(0, 8).map((skill) => (
                          <li key={skill}>
                            <Badge tone="neutral">{skill}</Badge>
                          </li>
                        ))}
                        {app.resumeSkills.length > 8 && (
                          <li>
                            <Badge tone="neutral">+{app.resumeSkills.length - 8}</Badge>
                          </li>
                        )}
                      </ul>
                    )}

                    {/* N8: Fit Report - cùng con số ứng viên đã thấy khi ứng tuyển */}
                    {app.fit ? (
                      <div className="flex flex-col gap-2 border-t border-line pt-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-expanded={fitOpen}
                            leftIcon={<ClipboardCheck className="size-4" aria-hidden="true" />}
                            onClick={() => setOpenFitId(fitOpen ? null : app.id)}
                          >
                            {fitOpen ? t.fitReport.hide : t.fitReport.open}
                          </Button>
                          <span className="text-ink-soft">
                            {t.fitReport.matchedCount.replace('{count}', String(app.fit.matchedCount))}
                          </span>
                          {app.fit.missingSkills.length > 0 && (
                            <span className="text-danger-700">
                              {t.fitReport.missing}: {app.fit.missingSkills.slice(0, 3).join(', ')}
                              {app.fit.missingSkills.length > 3 ? ` +${app.fit.missingSkills.length - 3}` : ''}
                            </span>
                          )}
                          {app.fit.claimedSkills.length > 0 && (
                            <span className="text-info-700">
                              {t.fitReport.claimed}: {app.fit.claimedSkills.join(', ')}
                            </span>
                          )}
                        </div>
                        {fitOpen && <FitReportCard matchId={app.fit.matchId} />}
                      </div>
                    ) : (
                      <p className="border-t border-line pt-3 text-xs text-muted">{t.fitReport.notAvailable}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Drawer>

      {previewApp && (
        <ResumePdfPreviewModal
          key={previewApp.id}
          isOpen
          resumeId={previewApp.resumeId}
          candidateName={previewApp.candidateName}
          candidateEmail={previewApp.candidateEmail}
          onClose={() => setPreviewApp(null)}
        />
      )}

      <ConfirmDialog
        open={deleteApp !== null}
        onClose={() => setDeleteApp(null)}
        onConfirm={confirmDelete}
        title={t.jdApplicants.deleteTitle}
        message={t.jdApplicants.deleteMessage.replace('{name}', deleteApp?.candidateName || t.resumeView.candidateFallback)}
        confirmLabel={t.common.delete}
        danger
        loading={deleting}
      />
    </>
  );
};

export default JdApplicantsModal;
