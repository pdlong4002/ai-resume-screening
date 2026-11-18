import { cn } from './cn';

export type LogoProps = {
  /** `full`: chữ "scr" + đôi mắt + "nly". `mark`: chỉ đôi mắt trong ô vuông (sidebar thu gọn, favicon). */
  variant?: 'full' | 'mark';
  /** `light` trên nền trắng/sáng, `dark` trên nền xanh đậm (trang đăng nhập). */
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
};

const TEXT_SIZE = { sm: 'text-lg', md: 'text-xl', lg: 'text-2xl', xl: 'text-5xl' };
const MARK_SIZE = { sm: 'size-8', md: 'size-9', lg: 'size-11', xl: 'size-16' };

/** Đôi mắt thay cho "ee": hai vòng tròn, đồng tử nhìn sang phải như đang đọc CV. */
function Eyes({ tone }: { tone: 'light' | 'dark' }) {
  const eye = tone === 'light' ? 'fill-brand-700' : 'fill-brand-200';
  const pupil = tone === 'light' ? 'fill-brand-200' : 'fill-brand-900';
  return (
    <svg viewBox="0 0 72 38" aria-hidden="true" className="h-[0.78em] w-auto shrink-0 translate-y-[0.08em]">
      <circle cx="17" cy="19" r="15" className={eye} />
      <circle cx="22" cy="19" r="6" className={pupil} />
      <circle cx="53" cy="19" r="15" className={eye} />
      <circle cx="58" cy="19" r="6" className={pupil} />
    </svg>
  );
}

/** Mark đôi mắt trong ô vuông bo góc, giống favicon. */
function Mark({ tone, className }: { tone: 'light' | 'dark'; className?: string }) {
  const box = tone === 'light' ? 'fill-brand-700' : 'fill-brand-200';
  const eye = tone === 'light' ? 'fill-brand-200' : 'fill-brand-900';
  const pupil = tone === 'light' ? 'fill-brand-700' : 'fill-brand-200';
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn('shrink-0', className)}>
      <rect width="48" height="48" rx="11" className={box} />
      <circle cx="15" cy="24" r="9" className={eye} />
      <circle cx="33" cy="24" r="9" className={eye} />
      <circle cx="18" cy="24" r="4" className={pupil} />
      <circle cx="36" cy="24" r="4" className={pupil} />
    </svg>
  );
}

/** Logo Screenly (phương án G, chốt 2026-11-18). Trình đọc màn hình đọc là "Screenly". */
export function Logo({ variant = 'full', tone = 'light', size = 'md', className }: LogoProps) {
  if (variant === 'mark') {
    return (
      <span role="img" aria-label="Screenly" className={cn('inline-flex', className)}>
        <Mark tone={tone} className={MARK_SIZE[size]} />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label="Screenly"
      className={cn(
        'inline-flex select-none items-center font-extrabold leading-none tracking-[-0.035em]',
        tone === 'light' ? 'text-ink' : 'text-white',
        TEXT_SIZE[size],
        className,
      )}
    >
      <span aria-hidden="true">scr</span>
      <Eyes tone={tone} />
      <span aria-hidden="true">nly</span>
    </span>
  );
}

export default Logo;
