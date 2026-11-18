import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, FileText, Sparkles, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, jdService, matchingService } from '../../services';
import type { JdResponse, MatchResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, Button, cn, EmptyState, Modal, Skeleton, Textarea } from '../../ui';
import { FitReportCard } from '../Match';

interface ApplyJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  jd: JdResponse | null;
  onSuccess?: () => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? '';

/**
 * Ứng tuyển (U6c): chọn CV, xem Fit Report (N8) rồi nộp. Lỗi hiện trong hộp thoại; nộp xong mới toast.
 * Trang gọi nên đặt `key` theo JD để mỗi lần mở là trạng thái mới.
 */
export const ApplyJobModal: React.FC<ApplyJobModalProps> = ({ isOpen, onClose, jd, onSuccess }) => {
  const { t } = useLanguageStore();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pickedResumeId, setPickedResumeId] = useState<number | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Fit Report gắn theo resumeId: đổi CV thì báo cáo cũ tự ẩn
  const [fitPreview, setFitPreview] = useState<{ resumeId: number; match: MatchResponse } | null>(null);
  const [isLoadingFit, setIsLoadingFit] = useState(false);

  const resumesQuery = useQuery({
    queryKey: ['resumes', 'me'],
    queryFn: () => resumeService.getMyResumes(),
    enabled: isOpen,
  });
  // Chỉ CV riêng của ứng viên (không phải CV trong screening của recruiter)
  const resumes = (resumesQuery.data ?? []).filter((r) => !r.screeningId);
  const selectedResumeId = pickedResumeId ?? resumes[0]?.id ?? null;

  if (!jd) return null;

  const uploadResume = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setInfo(null);
    if (file.size > MAX_FILE_BYTES) {
      setError(t.applyModal.fileTooLarge);
      return;
    }
    setIsUploading(true);
    try {
      const res = await resumeService.uploadResume(file);
      await queryClient.invalidateQueries({ queryKey: ['resumes', 'me'] });
      if (res?.resumeId) setPickedResumeId(res.resumeId);
      setInfo(t.applyModal.uploadedParsing);
    } catch (err: unknown) {
      setError(apiMessage(err) || t.applyModal.uploadFailed);
    } finally {
      setIsUploading(false);
    }
  };

  const previewFit = async () => {
    if (!selectedResumeId) return;
    const resumeId = selectedResumeId;
    setError(null);
    setIsLoadingFit(true);
    try {
      // Cùng API với "So khớp": kết quả được lưu lại nên nhà tuyển dụng thấy đúng con số này
      const match = await matchingService.matchResumeWithJd({ resumeId, jdId: jd.id });
      setFitPreview({ resumeId, match });
    } catch (err: unknown) {
      setError(apiMessage(err).includes('READY') ? t.fitReport.notReady : t.fitReport.failed);
    } finally {
      setIsLoadingFit(false);
    }
  };

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId) {
      setError(t.applyModal.selectRequired);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await jdService.applyToJob(jd.id, { resumeId: selectedResumeId, note: coverNote.trim() || undefined });
      setIsSubmitting(false);
      onSuccess?.();
      onClose();
      toast.success(t.exploreJobsPage.applySuccess);
    } catch (err: unknown) {
      setError(apiMessage(err) || t.applyModal.applyFailed);
      setIsSubmitting(false);
    }
  };

  const busy = isSubmitting || isUploading;
  const close = () => {
    if (busy) return;
    onClose();
  };

  const uploadButton = (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => fileInputRef.current?.click()}
      loading={isUploading}
      leftIcon={<Upload className="size-4" aria-hidden="true" />}
    >
      {t.exploreJobsPage.uploadNewResume}
    </Button>
  );

  return (
    <Modal
      open={isOpen}
      onClose={close}
      size="lg"
      title={t.exploreJobsPage.applyModalTitle}
      description={jd.title}
      closeOnBackdrop={!busy}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="apply-job-form" loading={isSubmitting} disabled={!selectedResumeId || isUploading}>
            {isSubmitting ? t.exploreJobsPage.applying : t.exploreJobsPage.confirmApply}
          </Button>
        </>
      }
    >
      <form id="apply-job-form" onSubmit={apply} className="flex flex-col gap-5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => {
            uploadResume(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="apply-resume-label" className="text-sm font-semibold text-ink">
              {t.exploreJobsPage.selectResume}
            </h3>
            {resumes.length > 0 && uploadButton}
          </div>

          {resumesQuery.isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : resumesQuery.isError ? (
            <p role="alert" className="text-sm text-danger-700">
              {t.applyModal.loadResumesFailed}
            </p>
          ) : resumes.length === 0 ? (
            <EmptyState
              icon={<FileText className="size-5" />}
              title={t.applyModal.noResumes}
              description={t.applyModal.noResumesDesc}
              action={uploadButton}
            />
          ) : (
            <div role="radiogroup" aria-labelledby="apply-resume-label" className="flex max-h-60 flex-col gap-2 overflow-y-auto pr-1">
              {resumes.map((resume) => {
                const isSelected = selectedResumeId === resume.id;
                const parsed = resume.parsedData;
                const expYears = parsed?.totalYearsExperience;
                const skills = [...(parsed?.skills?.languages || []), ...(parsed?.skills?.frameworks || [])];
                const notReady = resume.status !== 'READY';
                return (
                  <label
                    key={resume.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-control border p-3 transition-colors',
                      isSelected ? 'border-brand-700 bg-brand-50' : 'border-line bg-surface hover:border-line-strong',
                    )}
                  >
                    <input
                      type="radio"
                      name="apply-resume"
                      className="size-4 shrink-0 accent-brand-700"
                      checked={isSelected}
                      onChange={() => setPickedResumeId(resume.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{parsed?.fullName || resume.originalFilename}</p>
                      <p className="truncate text-xs text-muted">
                        {expYears != null && (expYears === 0 ? t.common.fresher : `${expYears} ${t.common.years}`)}
                        {expYears != null && skills.length > 0 && ' · '}
                        {skills.slice(0, 3).join(', ')}
                        {expYears == null && skills.length === 0 && resume.originalFilename}
                      </p>
                    </div>
                    {notReady && (
                      <Badge tone={resume.status === 'FAILED' ? 'danger' : 'warning'} dot={resume.status !== 'FAILED'}>
                        {resume.status === 'FAILED' ? t.resumes.failed : t.resumes.processing}
                      </Badge>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {info && (
          <p role="status" className="rounded-control border border-line bg-brand-50 p-3 text-sm text-brand-900">
            {info}
          </p>
        )}

        {/* N8: Fit Report trước khi nộp */}
        {selectedResumeId &&
          (fitPreview?.resumeId === selectedResumeId ? (
            <FitReportCard match={fitPreview.match} />
          ) : (
            <Button
              variant="secondary"
              fullWidth
              onClick={previewFit}
              loading={isLoadingFit}
              leftIcon={<Sparkles className="size-4" aria-hidden="true" />}
            >
              {isLoadingFit ? t.fitReport.loading : t.fitReport.preview}
            </Button>
          ))}

        <Textarea
          label={t.exploreJobsPage.coverNote}
          rows={3}
          value={coverNote}
          onChange={(e) => setCoverNote(e.target.value)}
          placeholder={t.exploreJobsPage.coverNotePlaceholder}
        />

        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-control border border-danger-600/30 bg-danger-50 p-3 text-sm text-danger-700">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>
  );
};

export default ApplyJobModal;
