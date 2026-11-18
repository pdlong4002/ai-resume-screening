import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { jdService, screeningService } from '../services';
import type { CreateScreeningRequest } from '../types';
import { useLanguageStore } from '../store';
import { Badge, Button, Card, CardBody, CardHeader, cn, Input, PageHeader, Skeleton, TabPanel, Tabs, Textarea } from '../ui';

type JdSource = 'sample' | 'existing' | 'custom';
const MIN_JD_CHARS = 30;

type Choice = { id: number; title: string; summary?: string; skills: string[] };

function ChoiceList({ name, items, value, onChange }: {
  name: string;
  items: Choice[];
  value: number | null;
  onChange: (id: number) => void;
}) {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {items.map((item) => (
        <li key={item.id}>
          <label
            className={cn(
              'flex h-full cursor-pointer items-start gap-3 rounded-card border px-3.5 py-3 transition-colors',
              value === item.id ? 'border-brand-600 bg-brand-50' : 'border-line hover:border-brand-300',
            )}
          >
            <input
              type="radio"
              name={name}
              className="mt-1 size-4 accent-brand-700"
              checked={value === item.id}
              onChange={() => onChange(item.id)}
            />
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{item.title}</span>
              {item.summary && <span className="line-clamp-2 text-xs text-muted">{item.summary}</span>}
              {item.skills.length > 0 && (
                <span className="flex flex-wrap gap-1">
                  {item.skills.slice(0, 4).map((s) => (
                    <Badge key={s} tone="neutral">
                      {s}
                    </Badge>
                  ))}
                  {item.skills.length > 4 && <Badge tone="neutral">+{item.skills.length - 4}</Badge>}
                </span>
              )}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/**
 * Tạo phiên lọc hồ sơ (U6h): đặt tên, chọn JD mẫu / JD của tôi / dán JD.
 * `?jdId=` (mở từ Tin tuyển dụng) chọn sẵn JD đó. Lỗi hiện ngay dưới form.
 */
export const NewScreeningPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguageStore();
  const [searchParams] = useSearchParams();
  const presetJdId = Number(searchParams.get('jdId')) || null;

  const [name, setName] = useState('');
  const [source, setSource] = useState<JdSource>(presetJdId ? 'existing' : 'sample');
  const [pickedSampleId, setPickedSampleId] = useState<number | null>(null);
  const [pickedExistingId, setPickedExistingId] = useState<number | null>(presetJdId);
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');
  const [errors, setErrors] = useState<{ name?: string; jd?: string; title?: string; text?: string; submit?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const samplesQuery = useQuery({ queryKey: ['jds', 'samples'], queryFn: () => jdService.getSampleJds(), staleTime: 5 * 60_000 });
  const mineQuery = useQuery({ queryKey: ['jds', 'mine'], queryFn: () => jdService.getMyJobDescriptions() });

  const samples: Choice[] = (samplesQuery.data ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    summary: s.summary,
    skills: s.parsedData?.requiredSkills || s.requiredSkills || [],
  }));
  const mine: Choice[] = (mineQuery.data ?? []).map((jd) => ({
    id: jd.id,
    title: jd.title,
    skills: jd.parsedData?.requiredSkills || jd.requiredSkills?.map((s) => s.canonicalName) || [],
  }));
  const sampleId = pickedSampleId ?? samples[0]?.id ?? null;
  const existingId = pickedExistingId ?? mine[0]?.id ?? null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = t.newScreeningForm.errorName;
    const payload: CreateScreeningRequest = { name: name.trim() };
    if (source === 'sample') {
      if (sampleId === null) next.jd = t.newScreeningForm.errorSample;
      else payload.sampleJdId = sampleId;
    } else if (source === 'existing') {
      if (existingId === null) next.jd = t.newScreeningForm.errorExisting;
      else payload.jdId = existingId;
    } else {
      if (!customTitle.trim()) next.title = t.newScreeningForm.errorTitle;
      if (customText.trim().length < MIN_JD_CHARS) next.text = t.newScreeningForm.errorText.replace('{n}', String(MIN_JD_CHARS));
      payload.jdTitle = customTitle.trim();
      payload.jdRawText = customText.trim();
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const res = await screeningService.createScreening(payload);
      queryClient.invalidateQueries({ queryKey: ['screenings'] });
      if (source === 'custom') queryClient.invalidateQueries({ queryKey: ['jds', 'mine'] });
      toast.success(t.newScreeningForm.created);
      navigate(`/screenings/${res.id}`);
    } catch (err: unknown) {
      setErrors({ submit: (err as Error).message || t.newScreeningForm.createFailed });
      setSubmitting(false);
    }
  };

  const listSkeleton = (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
  );

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader
        breadcrumb={
          <Link to="/screenings" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t.screeningPage.pageTitle}
          </Link>
        }
        title={t.newScreening.title}
        description={t.newScreening.subtitle}
      />

      <form onSubmit={submit} noValidate className="flex max-w-4xl flex-col gap-6">
        <Card>
          <CardHeader title={`1. ${t.newScreening.step1}`} />
          <CardBody>
            <Input
              label={t.newScreening.campaignName}
              required
              placeholder={t.newScreening.campaignNamePlaceholder}
              hint={t.newScreening.campaignNameHelp}
              error={errors.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={submitting}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={`2. ${t.newScreening.step2}`} />
          <CardBody className="flex flex-col gap-4">
            <Tabs
              items={[
                { id: 'sample', label: t.newScreening.sampleJds, count: samples.length },
                { id: 'existing', label: t.newScreening.myJds, count: mine.length },
                { id: 'custom', label: t.newScreening.pasteCustomJd },
              ]}
              value={source}
              onChange={(id) => {
                setSource(id);
                setErrors((e) => ({ ...e, jd: undefined }));
              }}
              ariaLabel={t.newScreening.step2}
              idPrefix="screening-jd"
            />
            <TabPanel tab={source} idPrefix="screening-jd">
              <fieldset disabled={submitting} className="flex flex-col gap-3">
                {source === 'sample' && (
                  <>
                    <legend className="mb-3 text-sm text-muted">{t.newScreening.sampleJdsDesc}</legend>
                    {samplesQuery.isLoading ? (
                      listSkeleton
                    ) : samples.length === 0 ? (
                      <p className="text-sm text-muted">{t.newScreening.noSampleJds}</p>
                    ) : (
                      <ChoiceList name="screening-sample" items={samples} value={sampleId} onChange={setPickedSampleId} />
                    )}
                  </>
                )}
                {source === 'existing' && (
                  <>
                    <legend className="mb-3 text-sm text-muted">{t.newScreening.existingJdsDesc}</legend>
                    {mineQuery.isLoading ? (
                      listSkeleton
                    ) : mine.length === 0 ? (
                      <div className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center">
                        <p className="text-sm font-semibold text-ink">{t.newScreening.noCustomJds}</p>
                        <p className="text-sm text-muted">{t.newScreening.noCustomJdsDesc}</p>
                      </div>
                    ) : (
                      <ChoiceList name="screening-existing" items={mine} value={existingId} onChange={setPickedExistingId} />
                    )}
                  </>
                )}
                {source === 'custom' && (
                  <>
                    <Input
                      label={t.newScreening.jobPositionTitle}
                      required
                      placeholder={t.newScreening.jobTitlePlaceholder}
                      error={errors.title}
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                    />
                    <Textarea
                      label={t.newScreening.jdContent}
                      required
                      rows={8}
                      placeholder={t.newScreening.jdContentPlaceholder}
                      hint={t.newScreening.jdContentHelp}
                      error={errors.text}
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                    />
                  </>
                )}
              </fieldset>
            </TabPanel>
            {errors.jd && (
              <p role="alert" className="text-sm text-danger-700">
                {errors.jd}
              </p>
            )}
          </CardBody>
        </Card>

        {submitting && (
          <p role="status" className="rounded-control bg-brand-50 px-3 py-2.5 text-sm text-ink-soft">
            {t.newScreening.creatingBtn}
          </p>
        )}
        {errors.submit && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {errors.submit}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => navigate('/screenings')} disabled={submitting}>
            {t.common.cancel}
          </Button>
          <Button type="submit" loading={submitting} leftIcon={<Sparkles className="size-4" aria-hidden="true" />}>
            {t.newScreening.createBtn}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default NewScreeningPage;
