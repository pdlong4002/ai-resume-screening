/**
 * Format years of experience to 1 decimal place (0.x) without unnecessary trailing zeros.
 * Examples:
 *  0.3333333333333333 -> "0.3"
 *  0.33 -> "0.3"
 *  0 -> "0"
 *  1.5 -> "1.5"
 *  2 -> "2"
 */
export const formatYearsExperience = (years?: number | null): string => {
  if (years == null || isNaN(Number(years)) || Number(years) <= 0) {
    return '0';
  }
  const num = Number(years);
  const rounded = Math.round(num * 10) / 10;
  return rounded.toString();
};

/** N5: "5 phút trước" / "5 minutes ago" theo ngôn ngữ đang chọn (quá 7 ngày thì hiện ngày). */
export const formatRelativeTime = (iso: string, lang: 'vi' | 'en' | string): string => {
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const date = new Date(iso);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);
  if (abs >= 7 * 86400) return date.toLocaleDateString(locale);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (abs < 60) return rtf.format(diffSeconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour');
  return rtf.format(Math.round(diffSeconds / 86400), 'day');
};
