import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { jdService, matchingService, resumeService } from '../../services';
import type { ResumeResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge, Button, cn, Input, Modal, Skeleton, TabPanel, Tabs, Textarea } from '../../ui';

export interface NewMatchDialogProps {
  open: boolean;
  onClose: () => void;
  /** Mở từ thẻ CV: chọn sẵn CV này (nếu đã phân tích xong). */
  initialResumeId?: number;
  /** Mở từ thẻ việc làm: JD đã có, chỉ cần chọn CV. */
  jd?: { id: number; title: string };
  /** N12: JD gửi từ bookmarklet (trang tuyển dụng khác): mở sẵn ô dán text với nội dung này. */
  initialJd?: { title: string; text: string };
}

type JdSource = 'sample' | 'text';
type Phase = 'idle' | 'jd' | 'match';
const TAB_PREFIX = 'new-match';

const ChoiceCard = ({ checked, children }: { checked: boolean; children: React.ReactNode }) => (
  <span
    className={cn(
      'flex w-full items-start gap-3 rounded-card border px-3.5 py-3 transition-colors',
      checked ? 'border-brand-600 bg-brand-50' : 'border-line hover:border-brand-300',
    )}
  >
    {children}
  </span>
);

/**
 * So khớp mới (U6f, U7): hộp thoại thay cho trang /new-match. Mở từ thẻ CV (chọn sẵn CV),
 * thẻ việc làm (chọn sẵn JD) hoặc trang Kết quả match. Lỗi và tiến độ hiện trong hộp thoại;
 * xong thì đóng, chuyển sang trang kết quả rồi mới toast.
 * Trang gọi đặt `key` để mỗi lần mở là trạng thái mới.
 */
export const NewMatchDialog: React.FC<NewMatchDialogProps> = ({ open, onClose, initialResumeId, jd, initialJd }) => {
  const { t } = useLanguageStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [pickedResumeId, setPickedResumeId] = useState<number | null>(null);
  const [source, setSource] = useState<JdSource>(initialJd ? 'text' : 'sample');
  const [pickedSampleId, setPickedSampleId] = useState<number | null>(null);
  const [title, setTitle] = useState(initialJd?.title ?? '');
  const [text, setText] = useState(initialJd?.text ?? '');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [jdUrl, setJdUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlNote, setUrlNote] = useState<string | null>(null);

  const fetchFromUrl = async () => {
    setFetchingUrl(true);
    setUrlError(null);
    setUrlNote(null);
    try {
      const imported = await jdService.fetchFromUrl(jdUrl.trim());
      setText(imported.text);
      if (imported.title && !title.trim()) setTitle(imported.title.slice(0, 150));
      setUrlNote(imported.cleaned ? t.newMatch.urlCleaned : t.newMatch.urlNotCleaned);
    } catch (err) {
      // Backend trả lý do + lời nhắn tự copy; không có thì dùng câu chung
      setUrlError((err as { response?: { data?: { message?: string } } }).response?.data?.message || t.newMatch.fetchUrlFailed);
    } finally {
      setFetchingUrl(false);
    }
  };
  const busy = phase !== 'idle';

  const resumesQuery = useQuery({
    queryKey: ['resumes', 'me'],
    queryFn: () => resumeService.getMyResumes(),
    enabled: open,
  });
  const samplesQuery = useQuery({
    queryKey: ['jds', 'samples'],
    queryFn: () => jdService.getSampleJds(),
    enabled: open && !jd,
    staleTime: 5 * 60_000,
  });

  const resumes = resumesQuery.data ?? [];
  const ready = resumes.filter((r) => r.status === 'READY');
  const processingCount = resumes.filter((r) => r.status === 'UPLOADED' || r.status === 'PROCESSING').length;
  const samples = samplesQuery.data ?? [];

  // Mặc định: CV được truyền vào (nếu sẵn sàng), không thì CV sẵn sàng đầu tiên; JD mẫu đầu tiên
  const resumeId =
    pickedResumeId ?? ready.find((r) => r.id === initialResumeId)?.id ?? ready[0]?.id ?? null;
  const sampleId = pickedSampleId ?? samples[0]?.id ?? null;

  const close = () => {
    if (!busy) onClose();
  };

  const submit = async () => {
    setError(null);
    if (resumeId === null) {
      setError(t.matchDialog.errorNoResume);
      return;
    }
    if (!jd && source === 'sample' && sampleId === null) {
      setError(t.matchDialog.errorNoSample);
      return;
    }
    if (!jd && source === 'text' && !text.trim()) {
      setError(t.matchDialog.errorNoText);
      return;
    }

    try {
      let jdId = jd?.id;
      if (jdId === undefined) {
        setPhase('jd');
        const sample = samples.find((s) => s.id === sampleId);
        const created =
          source === 'sample'
            ? await jdService.createJobDescription({ sampleId: sampleId ?? undefined, title: sample?.title, text: sample?.rawText })
            : await jdService.createJobDescription({ title: title.trim() || undefined, text: text.trim() });
        jdId = created.id;
      }
      setPhase('match');
      const result = await matchingService.matchResumeWithJd({ resumeId, jdId });
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      onClose();
      navigate(`/matches/${result.id}`);
      toast.success(t.matchDialog.done);
    } catch (err: unknown) {
      setPhase('idle');
      setError((err as Error).message || t.matchDialog.failed);
    }
  };

  const resumeLabel = (r: ResumeResponse) => r.parsedData?.fullName || r.originalFilename;

  return (
    <Modal
      open={open}
      onClose={close}
      closeOnBackdrop={!busy}
      size="lg"
      title={t.matchDialog.title}
      description={jd ? t.matchDialog.subtitleWithJd.replace('{title}', jd.title) : t.matchDialog.subtitle}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            {t.ui.cancel}
          </Button>
          <Button
            onClick={submit}
            loading={busy}
            disabled={resumeId === null}
            leftIcon={<Sparkles className="size-4" aria-hidden="true" />}
          >
            {t.matchDialog.submit}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Bước 1: CV */}
        <fieldset className="flex flex-col gap-3" disabled={busy}>
          <legend className="mb-3 text-sm font-bold text-ink">{t.matchDialog.stepResume}</legend>
          {resumesQuery.isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : ready.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-card border border-dashed border-line-strong px-4 py-4 text-sm">
              <p className="font-semibold text-ink">{t.matchDialog.noReadyResume}</p>
              <p className="text-muted">
                {processingCount > 0 ? t.matchDialog.resumesProcessing : t.matchDialog.noReadyResumeHint}
              </p>
              <Link to="/my-resume" onClick={onClose} className="font-semibold text-brand-700 hover:underline">
                {t.matchDialog.goToResumes}
              </Link>
            </div>
          ) : (
            <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto">
              {ready.map((r) => (
                <li key={r.id}>
                  <label className="block cursor-pointer">
                    <ChoiceCard checked={resumeId === r.id}>
                      <input
                        type="radio"
                        name="match-resume"
                        className="mt-1 size-4 accent-brand-700"
                        checked={resumeId === r.id}
                        onChange={() => setPickedResumeId(r.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{resumeLabel(r)}</span>
                        <span className="block truncate text-xs text-muted">{r.originalFilename}</span>
                      </span>
                    </ChoiceCard>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {ready.length > 0 && processingCount > 0 && (
            <p className="text-xs text-muted">{t.matchDialog.resumesProcessing}</p>
          )}
        </fieldset>

        {/* Bước 2: JD */}
        <fieldset className="flex flex-col gap-3" disabled={busy}>
          <legend className="mb-3 text-sm font-bold text-ink">{t.matchDialog.stepJd}</legend>
          {jd ? (
            <p className="flex items-center gap-2 rounded-card border border-line bg-surface-muted px-3.5 py-3 text-sm font-semibold text-ink">
              <Briefcase className="size-4 text-brand-700" aria-hidden="true" />
              {jd.title}
            </p>
          ) : (
            <>
              <Tabs
                items={[
                  { id: 'sample', label: t.matchDialog.sourceSample },
                  { id: 'text', label: t.matchDialog.sourceText },
                ]}
                value={source}
                onChange={setSource}
                ariaLabel={t.matchDialog.stepJd}
                idPrefix={TAB_PREFIX}
              />
              <TabPanel tab={source} idPrefix={TAB_PREFIX}>
                {source === 'sample' ? (
                  samplesQuery.isLoading ? (
                    <div className="flex flex-col gap-2">
                      <Skeleton className="h-16" />
                      <Skeleton className="h-16" />
                    </div>
                  ) : samples.length === 0 ? (
                    <p className="text-sm text-muted">{t.matchDialog.noSamples}</p>
                  ) : (
                    <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                      {samples.map((s) => {
                        const skills = s.parsedData?.requiredSkills || s.requiredSkills || [];
                        return (
                          <li key={s.id}>
                            <label className="block cursor-pointer">
                              <ChoiceCard checked={sampleId === s.id}>
                                <input
                                  type="radio"
                                  name="match-sample"
                                  className="mt-1 size-4 accent-brand-700"
                                  checked={sampleId === s.id}
                                  onChange={() => setPickedSampleId(s.id)}
                                />
                                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                                  <span className="text-sm font-semibold text-ink">{s.title}</span>
                                  {skills.length > 0 && (
                                    <span className="flex flex-wrap gap-1">
                                      {skills.slice(0, 5).map((sk) => (
                                        <Badge key={sk} tone="neutral">
                                          {sk}
                                        </Badge>
                                      ))}
                                      {skills.length > 5 && <Badge tone="neutral">+{skills.length - 5}</Badge>}
                                    </span>
                                  )}
                                </span>
                              </ChoiceCard>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )
                ) : (
                  <div className="flex flex-col gap-3">
                    {/* N21: lấy JD từ link; không được thì người dùng tự copy (lỗi hiện tại chỗ vì đang trong dialog) */}
                    <div className="flex items-end gap-2">
                      <Input
                        type="url"
                        label={t.newMatch.urlLabel}
                        placeholder={t.newMatch.urlPlaceholder}
                        hint={urlError ? undefined : (urlNote ?? t.newMatch.fetchUrlHint)}
                        error={urlError ?? undefined}
                        value={jdUrl}
                        onChange={(e) => setJdUrl(e.target.value)}
                        containerClassName="flex-1"
                      />
                      <Button type="button" variant="secondary" loading={fetchingUrl} disabled={!jdUrl.trim()} onClick={fetchFromUrl}>
                        {fetchingUrl ? t.newMatch.fetchingUrl : t.newMatch.fetchUrl}
                      </Button>
                    </div>
                    <Input
                      label={t.newMatch.jobTitleOptional}
                      placeholder={t.newMatch.jobTitlePlaceholder}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                    <Textarea
                      label={t.newMatch.jdContent}
                      required
                      rows={8}
                      placeholder={t.newMatch.jdTextPlaceholder}
                      hint={`${t.newMatch.parseNotice} · ${text.length} ${t.newMatch.chars}`}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                    />
                  </div>
                )}
              </TabPanel>
            </>
          )}
        </fieldset>

        {busy && (
          <p role="status" className="flex items-center gap-2 rounded-control bg-brand-50 px-3 py-2.5 text-sm text-ink-soft">
            <Loader2 className="size-4 animate-spin text-brand-700" aria-hidden="true" />
            {phase === 'jd' ? t.matchDialog.progressJd : t.matchDialog.progressMatch}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
};

export default NewMatchDialog;
