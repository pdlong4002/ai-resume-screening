import React from 'react';
import { BadgeCheck, Briefcase, CalendarClock, Clock, GraduationCap, Laptop, MapPin, Wallet } from 'lucide-react';
import type { JdResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { cn } from '../../ui';
import { postingSummary } from './jobPosting';

type Fact = { key: string; icon: React.ReactNode; label: string; value: string; tone?: 'brand' | 'danger' };

const icon = (I: typeof MapPin) => <I className="size-3.5 shrink-0" aria-hidden="true" />;

/**
 * N36 (G138): thông tin chính của tin dạng chip (địa điểm, lương, kinh nghiệm, cấp bậc, hình thức, loại hình, học vấn,
 * hạn nộp) trên thẻ tin. Ô nào không có thì ẩn; lương luôn hiện (không ghi số = "Thỏa thuận").
 */
export const JobPostingMeta: React.FC<{ jd: JdResponse; className?: string }> = ({ jd, className }) => {
  const { t, lang } = useLanguageStore();
  const tp = t.jobPosting;
  const s = postingSummary(jd, tp, lang);
  const years = jd.parsedData?.minYears ?? jd.minYears;
  const edu = jd.parsedData?.educationLevel ?? jd.educationLevel;

  const facts: Fact[] = [
    s.location && { key: 'loc', icon: icon(MapPin), label: tp.location, value: s.location },
    { key: 'salary', icon: icon(Wallet), label: tp.salary, value: s.salary, tone: 'brand' as const },
    years != null && {
      key: 'exp',
      icon: icon(Clock),
      label: tp.experience,
      value: years === 0 ? tp.noExperience : tp.yearsExperience.replace('{n}', String(years)),
    },
    s.jobLevel && { key: 'level', icon: icon(BadgeCheck), label: tp.jobLevel, value: s.jobLevel },
    s.workMode && { key: 'mode', icon: icon(Laptop), label: tp.workMode, value: s.workMode },
    s.employmentType && { key: 'type', icon: icon(Briefcase), label: tp.employmentType, value: s.employmentType },
    edu && {
      key: 'edu',
      icon: icon(GraduationCap),
      label: tp.education,
      value: tp.educationLevels[edu as keyof typeof tp.educationLevels] ?? edu,
    },
    s.deadline && {
      key: 'deadline',
      icon: icon(CalendarClock),
      label: tp.deadline,
      value: jd.expired ? tp.expired : s.deadline,
      tone: jd.expired ? ('danger' as const) : undefined,
    },
  ].filter(Boolean) as Fact[];

  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {facts.map((f) => (
        <li
          key={f.key}
          className={cn(
            'inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-xs font-medium',
            f.tone === 'brand' ? 'bg-brand-50 text-brand-800' : f.tone === 'danger' ? 'bg-danger-50 text-danger-700' : 'bg-surface-muted text-ink-soft',
          )}
        >
          {f.icon}
          <span className="sr-only">{f.label}: </span>
          {f.value}
        </li>
      ))}
    </ul>
  );
};

export default JobPostingMeta;
