import React from 'react';
import type { EmploymentType, JdPostingDetails, JobLevel, WorkMode } from '../../types';
import { useAuthStore, useLanguageStore } from '../../store';
import { Button, Input, Select } from '../../ui';
import { salaryRangeInvalid, todayIso, toWorkMode } from './jobPosting';

const WORK_MODES: WorkMode[] = ['ONSITE', 'HYBRID', 'REMOTE'];
const EMPLOYMENT_TYPES: EmploymentType[] = ['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT'];
const JOB_LEVELS: JobLevel[] = ['INTERN', 'FRESHER', 'JUNIOR', 'MIDDLE', 'SENIOR', 'LEAD'];

export interface JobPostingFieldsProps {
  value: JdPostingDetails;
  onChange: (next: JdPostingDetails) => void;
  /** Gợi ý từ AI (parsedData của JD); chỉ hiện khi ô tương ứng còn trống, người dùng bấm "Dùng" mới điền. */
  suggestions?: { location?: string | null; workMode?: string | null };
  /** Hạn nộp đang lưu: được giữ nguyên dù đã qua (ô ngày chỉ chặn ngày quá khứ khi đổi). */
  savedDeadline?: string | null;
}

/** N36 (G137): các ô thông tin tin tuyển dụng, dùng chung cho tạo tin và sửa tin. */
export const JobPostingFields: React.FC<JobPostingFieldsProps> = ({ value, onChange, suggestions, savedDeadline }) => {
  const tp = useLanguageStore().t.jobPosting;
  const profileCompany = useAuthStore().user?.company?.trim();
  const set = (patch: Partial<JdPostingDetails>) => onChange({ ...value, ...patch });
  const num = (raw: string) => (raw === '' ? null : Number(raw));

  const suggestedLocation = !value.location?.trim() && suggestions?.location?.trim() ? suggestions.location.trim() : null;
  const suggestedMode = !value.workMode ? toWorkMode(suggestions?.workMode) : null;
  const today = todayIso();
  const keepsPastDeadline = savedDeadline != null && value.applicationDeadline === savedDeadline;

  const suggestion = (label: string, apply: () => void) => (
    <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {tp.aiSuggestion.replace('{value}', label)}
      <Button type="button" variant="ghost" size="sm" onClick={apply}>
        {tp.useSuggestion}
      </Button>
    </span>
  );

  return (
    <fieldset className="flex flex-col gap-3 rounded-card border border-line p-4">
      <legend className="px-1 text-sm font-semibold text-ink">{tp.sectionTitle}</legend>
      <p className="text-xs text-muted">{tp.sectionHint}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label={tp.company}
          maxLength={255}
          placeholder={profileCompany || undefined}
          hint={profileCompany ? tp.companyHint.replace('{company}', profileCompany) : tp.companyHintNone}
          value={value.companyName ?? ''}
          onChange={(e) => set({ companyName: e.target.value })}
        />
        <div className="flex flex-col gap-1">
          <Input
            label={tp.location}
            maxLength={255}
            placeholder={tp.locationPlaceholder}
            value={value.location ?? ''}
            onChange={(e) => set({ location: e.target.value })}
          />
          {suggestedLocation && suggestion(suggestedLocation, () => set({ location: suggestedLocation }))}
        </div>
        <div className="flex flex-col gap-1">
          <Select
            label={tp.workMode}
            placeholder={tp.notSet}
            options={WORK_MODES.map((m) => ({ value: m, label: tp.workModes[m] }))}
            value={value.workMode ?? ''}
            onChange={(e) => set({ workMode: (e.target.value || null) as WorkMode | null })}
          />
          {suggestedMode && suggestion(tp.workModes[suggestedMode], () => set({ workMode: suggestedMode }))}
        </div>
        <Select
          label={tp.employmentType}
          placeholder={tp.notSet}
          options={EMPLOYMENT_TYPES.map((m) => ({ value: m, label: tp.employmentTypes[m] }))}
          value={value.employmentType ?? ''}
          onChange={(e) => set({ employmentType: (e.target.value || null) as EmploymentType | null })}
        />
        <Select
          label={tp.jobLevel}
          placeholder={tp.notSet}
          options={JOB_LEVELS.map((m) => ({ value: m, label: tp.jobLevels[m] }))}
          value={value.jobLevel ?? ''}
          onChange={(e) => set({ jobLevel: (e.target.value || null) as JobLevel | null })}
        />
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={999}
          step={1}
          label={tp.headcount}
          value={value.headcount ?? ''}
          onChange={(e) => set({ headcount: num(e.target.value) })}
        />
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          step={500000}
          label={tp.salaryMin}
          hint={tp.salaryHint}
          value={value.salaryMin ?? ''}
          onChange={(e) => set({ salaryMin: num(e.target.value) })}
        />
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          step={500000}
          label={tp.salaryMax}
          error={salaryRangeInvalid(value) ? tp.salaryRangeError : undefined}
          value={value.salaryMax ?? ''}
          onChange={(e) => set({ salaryMax: num(e.target.value) })}
        />
        <Input
          type="date"
          label={tp.deadline}
          hint={tp.deadlineHint}
          min={keepsPastDeadline ? undefined : today}
          value={value.applicationDeadline ?? ''}
          onChange={(e) => set({ applicationDeadline: e.target.value || null })}
        />
      </div>
    </fieldset>
  );
};

export default JobPostingFields;
