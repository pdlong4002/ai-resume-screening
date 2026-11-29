import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, BadgeCheck, Briefcase, CalendarClock, Check, Clock, Copy, GraduationCap, Laptop, MapPin, Wallet } from 'lucide-react';
import { postingSummary } from './jobPosting';
import { JdTextView } from './JdTextView';
import type { JdResponse } from '../../types';
import { jdService } from '../../services';
import { useLanguageStore } from '../../store';
import { Badge, Button, Modal, Skeleton, TabPanel, Tabs } from '../../ui';

export interface JobDescriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  jdId?: number | null;
  jdData?: JdResponse | null;
}

type JdTab = 'structured' | 'raw';

function Fact({ icon, label, value, loading }: { icon: React.ReactNode; label: string; value: React.ReactNode; loading: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-control border border-line bg-surface p-2.5">
      <span className="shrink-0 text-brand-700" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted">{label}</p>
        {loading ? <Skeleton className="mt-1 h-4 w-16" /> : <p className="truncate text-sm font-semibold text-ink">{value}</p>}
      </div>
    </div>
  );
}

function SkillSection({ title, hint, skills, tone, empty }: { title: string; hint: string; skills: string[]; tone: 'brand' | 'info'; empty: string }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-sm font-bold text-ink">
          {title} ({skills.length})
        </h3>
        <span className="text-xs text-muted">{hint}</span>
      </div>
      {skills.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <li key={skill}>
              <Badge tone={tone}>{skill}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{empty}</p>
      )}
    </section>
  );
}

/**
 * Chi tiết JD (U6c): thông số nhanh, tab "Yêu cầu & kỹ năng" / "Văn bản gốc". Dùng ở trang Việc làm,
 * Vị trí tuyển dụng và Screening. Không toast khi hộp thoại đang mở (toast bị nền che), lỗi hiện tại chỗ.
 */
export const JobDescriptionModal: React.FC<JobDescriptionModalProps> = ({ isOpen, onClose, jdId, jdData }) => {
  const { t, lang } = useLanguageStore();
  const [activeTab, setActiveTab] = useState<JdTab>('structured');
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);

  const query = useQuery({
    queryKey: ['jd', jdId],
    queryFn: () => jdService.getJobDescriptionById(jdId as number),
    enabled: isOpen && !jdData && !!jdId,
  });

  const jd = jdData ?? query.data ?? null;
  const loading = !jdData && query.isLoading;
  const parsed = jd?.parsedData;
  const rawText = jd?.rawText || '';

  const requiredSkills: string[] = parsed?.requiredSkills || jd?.requiredSkills?.map((s) => s.canonicalName) || [];
  const preferredSkills: string[] = parsed?.preferredSkills || jd?.preferredSkills?.map((s) => s.canonicalName) || [];
  const responsibilities: string[] = parsed?.responsibilities || jd?.responsibilities || [];
  const minYears = parsed?.minYears ?? jd?.minYears;
  const educationLevel = parsed?.educationLevel ?? jd?.educationLevel;
  // N36: ô recruiter điền ưu tiên hơn chữ AI đọc trong JD
  const posting = jd ? postingSummary(jd, t.jobPosting, lang) : null;
  const location = posting?.location;
  const workMode = posting?.workMode;

  const formatExperience = (years: number | null | undefined) => {
    if (years == null) return t.jdModal.notSpecified;
    if (years === 0) return t.jdModal.fresher;
    if (lang === 'vi') return `${years} ${t.jdModal.years}`;
    return `${years} ${years === 1 ? 'Year' : 'Years'}`;
  };

  const copyRawText = async () => {
    if (!rawText) return;
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
    setTimeout(() => setCopied(null), 2000);
  };

  const close = () => {
    setActiveTab('structured');
    setCopied(null);
    onClose();
  };

  const title = loading ? t.jdModal.loadingJd : jd?.title || parsed?.title || t.jdModal.title;

  return (
    <Modal
      open={isOpen}
      onClose={close}
      size="xl"
      title={jd?.companyName ? `${title} · ${jd.companyName}` : title}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <span>
            {t.jdModal.title}
            {jd?.id ? ` · #JD-${jd.id}` : ''}
          </span>
          {jd?.sourceType && <Badge>{jd.sourceType === 'SAMPLE' ? t.jdModal.sourceSample : t.jdModal.sourceCustom}</Badge>}
        </span>
      }
      footer={
        <>
          {rawText && (
            <Button
              variant="ghost"
              className="mr-auto"
              onClick={copyRawText}
              leftIcon={copied === 'ok' ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            >
              <span aria-live="polite">
                {copied === 'ok' ? t.jdModal.copiedContent : copied === 'failed' ? t.jdModal.copyFailed : t.jdModal.copyContent}
              </span>
            </Button>
          )}
          <Button variant="secondary" onClick={close}>
            {t.common.close}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {query.isError && !jdData && (
          <div role="alert" className="flex items-start gap-2.5 rounded-control border border-danger-600/30 bg-danger-50 p-3 text-sm text-danger-700">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t.jdModal.failedLoadJd}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Fact icon={<Clock className="size-4" />} label={t.jdModal.minExperience} value={formatExperience(minYears)} loading={loading} />
          <Fact
            icon={<GraduationCap className="size-4" />}
            label={t.jdModal.educationLevel}
            value={(educationLevel && t.jobPosting.educationLevels[educationLevel as keyof typeof t.jobPosting.educationLevels]) || educationLevel || t.jdModal.notSpecified}
            loading={loading}
          />
          <Fact icon={<MapPin className="size-4" />} label={t.jdModal.location} value={location || t.jdModal.notSpecified} loading={loading} />
          <Fact icon={<Laptop className="size-4" />} label={t.jdModal.workMode} value={workMode || t.jdModal.notSpecified} loading={loading} />
          <Fact icon={<Wallet className="size-4" />} label={t.jobPosting.salary} value={posting?.salary ?? t.jdModal.notSpecified} loading={loading} />
          <Fact icon={<BadgeCheck className="size-4" />} label={t.jobPosting.jobLevel} value={posting?.jobLevel || t.jdModal.notSpecified} loading={loading} />
          <Fact
            icon={<Briefcase className="size-4" />}
            label={t.jobPosting.employmentType}
            value={posting?.employmentType || t.jdModal.notSpecified}
            loading={loading}
          />
          <Fact
            icon={<CalendarClock className="size-4" />}
            label={t.jobPosting.deadline}
            value={jd?.expired ? t.jobPosting.expired : posting?.deadline || t.jdModal.notSpecified}
            loading={loading}
          />
        </div>

        <Tabs<JdTab>
          ariaLabel={t.jdModal.title}
          idPrefix="jd-modal"
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'structured', label: t.jdModal.tabStructured, count: requiredSkills.length + preferredSkills.length },
            { id: 'raw', label: t.jdModal.tabRawText },
          ]}
        />

        {loading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-1/3" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-28" />
            </div>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : activeTab === 'structured' ? (
          <TabPanel tab="structured" idPrefix="jd-modal" className="flex flex-col gap-5">
            <SkillSection
              title={t.jdModal.requiredSkills}
              hint={t.jdModal.requiredSkillsDesc}
              skills={requiredSkills}
              tone="brand"
              empty={t.jdModal.noSkillsParsed}
            />
            <SkillSection
              title={t.jdModal.preferredSkills}
              hint={t.jdModal.preferredSkillsDesc}
              skills={preferredSkills}
              tone="info"
              empty={t.jdModal.noSkillsParsed}
            />
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-ink">{t.jdModal.responsibilities}</h3>
              {responsibilities.length > 0 ? (
                <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-ink-soft marker:text-muted">
                  {responsibilities.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">{t.jdModal.noResponsibilities}</p>
              )}
            </section>
          </TabPanel>
        ) : (
          <TabPanel tab="raw" idPrefix="jd-modal" className="flex flex-col gap-2">
            <p className="text-xs text-muted">{t.jdModal.rawCharacters.replace('{count}', String(rawText.length))}</p>
            {rawText ? (
              <JdTextView text={rawText} />
            ) : (
              <p className="text-sm text-muted">{t.jdModal.noRawText}</p>
            )}
          </TabPanel>
        )}
      </div>
    </Modal>
  );
};
