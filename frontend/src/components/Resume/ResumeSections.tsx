import React from 'react';
import { Briefcase, Calendar, GraduationCap } from 'lucide-react';
import type { EducationItem, ExperienceItem, ProjectItem, ResumeSkillsData, ResumeStructuredData } from '../../types';
import { useLanguageStore } from '../../store';
import { Badge } from '../../ui';
import type { Translations } from '../../locales';

/**
 * Các khối hiển thị dữ liệu AI bóc tách từ CV (U6b), dùng chung cho modal CV đã phân tích
 * và modal xem CV của ứng viên.
 */

type T = Translations;

/** null → chưa rõ; 0 → Fresher; dưới 1 năm → số tháng; còn lại → số năm (1 chữ số thập phân). */
function formatExperience(t: T, years: number | null | undefined): string {
  if (years == null || Number.isNaN(Number(years))) return t.resumeView.notSpecified;
  if (years <= 0) return t.resumeView.fresher;
  if (years < 1) return t.resumeView.months.replace('{n}', String(Math.max(1, Math.round(years * 12))));
  return t.resumeView.years.replace('{n}', String(Math.round(years * 10) / 10));
}

function SectionTitle({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
      {icon && (
        <span className="text-brand-700" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </h3>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <li key={`${item}-${i}`}>
          <Badge tone="neutral" className="font-semibold">
            {item}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-card border border-line bg-surface-muted px-4 py-3">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <span className="text-brand-700" aria-hidden="true">
          {icon}
        </span>
        <span className="truncate">{value}</span>
      </dd>
    </div>
  );
}

/** Hàng số liệu tóm tắt: kinh nghiệm, học vấn và (tuỳ chọn) số vị trí + dự án. */
export function ResumeStats({ data, showRoles = false }: { data?: ResumeStructuredData; showRoles?: boolean }) {
  const { t } = useLanguageStore();
  return (
    <dl className={showRoles ? 'grid grid-cols-1 gap-3 sm:grid-cols-3' : 'grid grid-cols-1 gap-3 sm:grid-cols-2'}>
      <Stat
        icon={<Calendar className="size-4" />}
        label={t.resumeView.totalExperience}
        value={formatExperience(t, data?.totalYearsExperience)}
      />
      <Stat
        icon={<GraduationCap className="size-4" />}
        label={t.resumeView.educationLevel}
        value={data?.highestEducationLevel || t.resumeView.notSpecified}
      />
      {showRoles && (
        <Stat
          icon={<Briefcase className="size-4" />}
          label={t.resumeView.rolesCount}
          value={(data?.experience?.length ?? 0) + (data?.projects?.length ?? 0)}
        />
      )}
    </dl>
  );
}

/** Kỹ năng theo nhóm: ngôn ngữ, framework, CSDL, cloud, công cụ, khác. */
export function ResumeSkillGroups({ skills, withTitle = false }: { skills?: ResumeSkillsData; withTitle?: boolean }) {
  const { t } = useLanguageStore();
  const groups: { label: string; items?: string[] }[] = [
    { label: t.parsedModal.programmingLanguages, items: skills?.languages },
    { label: t.parsedModal.frameworksLibraries, items: skills?.frameworks },
    { label: t.parsedModal.databases, items: skills?.databases },
    { label: t.parsedModal.cloudDevOps, items: skills?.cloud },
    { label: t.parsedModal.toolsPlatforms, items: skills?.tools },
    { label: t.resumeView.otherSkills, items: skills?.other },
  ].filter((g) => g.items && g.items.length > 0);

  return (
    <section className="flex flex-col gap-3">
      {withTitle && <SectionTitle>{t.resumeView.skills}</SectionTitle>}
      {groups.length === 0 ? (
        <Empty>{t.resumeView.noSkills}</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.label} className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold text-muted">{g.label}</h4>
              <Chips items={g.items ?? []} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ItemCard({ title, subtitle, period, description, technologies }: {
  title?: string;
  subtitle?: string;
  period?: string;
  description?: string;
  technologies?: string[];
}) {
  return (
    <li className="flex flex-col gap-2 rounded-card border border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          {title && <h4 className="text-sm font-bold text-ink">{title}</h4>}
          {subtitle && <p className="text-sm font-semibold text-brand-700">{subtitle}</p>}
        </div>
        {period && <span className="shrink-0 text-xs text-muted tabular-nums">{period}</span>}
      </div>
      {description && <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{description}</p>}
      {technologies && technologies.length > 0 && <Chips items={technologies} />}
    </li>
  );
}

export function ResumeExperienceList({ items, withTitle = false }: { items?: ExperienceItem[]; withTitle?: boolean }) {
  const { t } = useLanguageStore();
  return (
    <section className="flex flex-col gap-3">
      {withTitle && <SectionTitle icon={<Briefcase className="size-4" />}>{t.resumeView.experience}</SectionTitle>}
      {!items || items.length === 0 ? (
        <Empty>{t.resumeView.noExperience}</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((exp, i) => (
            <ItemCard
              key={i}
              title={exp.title}
              subtitle={exp.company}
              period={exp.startDate ? `${exp.startDate} – ${exp.endDate || t.resumeView.present}` : undefined}
              description={exp.description}
              technologies={exp.technologies}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function ResumeProjectList({ items, withTitle = false }: { items?: ProjectItem[]; withTitle?: boolean }) {
  const { t } = useLanguageStore();
  return (
    <section className="flex flex-col gap-3">
      {withTitle && <SectionTitle icon={<Briefcase className="size-4" />}>{t.resumeView.projects}</SectionTitle>}
      {!items || items.length === 0 ? (
        <Empty>{t.resumeView.noProjects}</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((proj, i) => (
            <ItemCard key={i} title={proj.name} description={proj.description} technologies={proj.technologies} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function ResumeEducationList({ items }: { items?: EducationItem[] }) {
  const { t } = useLanguageStore();
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle icon={<GraduationCap className="size-4" />}>{t.resumeView.education}</SectionTitle>
      {!items || items.length === 0 ? (
        <Empty>{t.resumeView.noEducation}</Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((edu, i) => (
            <ItemCard
              key={i}
              title={edu.school || t.parsedModal.university}
              subtitle={[edu.degree, edu.major].filter(Boolean).join(' · ') || undefined}
              period={
                edu.startYear || edu.endYear
                  ? `${edu.startYear ?? ''} – ${edu.endYear ?? t.resumeView.present}`
                  : undefined
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}
