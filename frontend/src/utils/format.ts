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
