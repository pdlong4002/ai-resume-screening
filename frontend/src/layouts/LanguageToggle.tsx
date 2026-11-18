import { useLanguageStore } from '../store';
import { cn } from '../ui';

/** Chuyển ngôn ngữ dạng nút phân đoạn VI / EN (thanh trên cùng và trang đăng nhập). */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useLanguageStore();
  return (
    <div role="group" aria-label={t.ui.language} className={cn('inline-flex rounded-control border border-line bg-surface p-0.5', className)}>
      {(['vi', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={cn(
            'h-8 cursor-pointer rounded-chip px-2.5 text-xs font-bold uppercase transition-colors',
            lang === code ? 'bg-brand-200 text-brand-900' : 'text-ink-soft hover:bg-brand-50',
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

export default LanguageToggle;
