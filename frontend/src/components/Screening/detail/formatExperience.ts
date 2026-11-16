import type { Translations } from '../../../locales';

/** Hiển thị số năm kinh nghiệm theo ngôn ngữ ("2.5 Năm", "6 Months", "Fresher"...). */
export const formatExperience = (years: number | null | undefined, lang: string, t: Translations): string => {
  if (years == null) return t.common.notSpecified;
  if (years === 0) return t.common.fresher;
  if (years < 1) {
    const months = Math.round(years * 12);
    if (lang === 'vi') return `${months} Tháng`;
    return months <= 1 ? '1 Month' : `${months} Months`;
  }
  const rounded = Math.round(years * 10) / 10;
  if (lang === 'vi') return `${rounded} Năm`;
  return `${rounded} ${rounded === 1 ? 'Year' : 'Years'}`;
};
