import type { JdResponse, WorkMode } from '../../types';
import type { Translations } from '../../locales/en';

type Tp = Translations['jobPosting'];

/** Ngày hôm nay theo máy người dùng, dạng YYYY-MM-DD (cho `min` của ô ngày). */
export const todayIso = () => new Date().toLocaleDateString('sv-SE');

/** N36: chữ hình thức làm việc AI đọc được trong JD (tự do) → giá trị enum, không nhận ra thì null. */
export function toWorkMode(text?: string | null): WorkMode | null {
  const s = text?.toLowerCase() ?? '';
  if (/remote|từ xa/.test(s)) return 'REMOTE';
  if (/hybrid|kết hợp|linh hoạt/.test(s)) return 'HYBRID';
  if (/on-?site|office|văn phòng/.test(s)) return 'ONSITE';
  return null;
}

export const salaryRangeInvalid = (p: { salaryMin?: number | null; salaryMax?: number | null }) =>
  p.salaryMin != null && p.salaryMax != null && p.salaryMin > p.salaryMax;

/** AI đôi khi trả chữ "null" / "N/A" thay vì để trống (dữ liệu cũ trước khi backend lọc). */
export const realText = (v?: string | null) =>
  v && !/^(null|none|n\/?a|unknown|not specified|-)$/i.test(v.trim()) ? v.trim() : null;

const locale = (lang: string) => (lang === 'vi' ? 'vi-VN' : 'en-US');

/** N36 (G138): chữ hiển thị thông tin tin; ô recruiter điền ưu tiên hơn chữ AI đọc trong JD. */
export function postingSummary(jd: JdResponse, tp: Tp, lang: string) {
  const p = jd.posting ?? {};
  const money = (n: number) => n.toLocaleString(locale(lang));
  const salary =
    p.salaryMin != null && p.salaryMax != null
      ? tp.salaryRange.replace('{min}', money(p.salaryMin)).replace('{max}', money(p.salaryMax))
      : p.salaryMin != null
        ? tp.salaryFrom.replace('{min}', money(p.salaryMin))
        : p.salaryMax != null
          ? tp.salaryUpTo.replace('{max}', money(p.salaryMax))
          : tp.negotiable;
  return {
    location: realText(p.location) || realText(jd.parsedData?.location) || realText(jd.location),
    workMode: p.workMode ? tp.workModes[p.workMode] : realText(jd.parsedData?.workMode) || realText(jd.workMode),
    employmentType: p.employmentType ? tp.employmentTypes[p.employmentType] : null,
    jobLevel: p.jobLevel ? tp.jobLevels[p.jobLevel] : null,
    salary,
    deadline: p.applicationDeadline
      ? tp.deadlineOn.replace('{date}', new Date(`${p.applicationDeadline}T00:00:00`).toLocaleDateString(locale(lang)))
      : null,
  };
}

/** N36: lương cao nhất tin trả (để lọc "lương tối thiểu"); thỏa thuận thì null. */
export const topSalary = (jd: JdResponse) => jd.posting?.salaryMax ?? jd.posting?.salaryMin ?? null;

/** N36: hình thức làm việc của tin (ô đã chọn, không có thì đoán từ chữ AI đọc). */
export const workModeOf = (jd: JdResponse) => jd.posting?.workMode ?? toWorkMode(jd.parsedData?.workMode ?? jd.workMode);

export type JdBlock = { kind: 'heading'; text: string } | { kind: 'list'; items: string[] } | { kind: 'paragraph'; text: string };

const BULLET = /^\s*(?:[-*•+–·▪●]|\d+[.)])\s+/;

/**
 * Tách văn bản JD thành tiêu đề mục / danh sách / đoạn văn để hiển thị (không đổi chữ). Tiêu đề = dòng ngắn không phải
 * gạch đầu dòng và kết thúc bằng ":", viết hoa toàn bộ, hoặc ngay sau nó là gạch đầu dòng; dòng đầu ngắn = tên vị trí.
 */
export function parseJdText(text: string): JdBlock[] {
  const lines = text.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const blocks: JdBlock[] = [];
  const nextNonEmpty = (i: number) => lines.slice(i + 1).find((l) => l !== '');
  let breakParagraph = false;
  lines.forEach((line, i) => {
    const last = blocks[blocks.length - 1];
    if (!line) {
      breakParagraph = true;
      return;
    }
    const startsNew = breakParagraph;
    breakParagraph = false;
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, '');
      if (last?.kind === 'list') last.items.push(item);
      else blocks.push({ kind: 'list', items: [item] });
      return;
    }
    const short = line.length <= 70 && !/[.;]$/.test(line);
    const next = nextNonEmpty(i);
    const allCaps = line === line.toUpperCase() && /\p{L}/u.test(line);
    if (short && (blocks.length === 0 || /[:：]$/.test(line) || allCaps || (next !== undefined && BULLET.test(next)))) {
      blocks.push({ kind: 'heading', text: line.replace(/[:：]$/, '') });
      return;
    }
    if (last?.kind === 'paragraph' && !startsNew) last.text += '\n' + line;
    else blocks.push({ kind: 'paragraph', text: line });
  });
  return blocks;
}
