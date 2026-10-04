import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguageStore } from '../store';

export interface LanguageSwitcherProps {
  className?: string;
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  className = '',
  compact = false,
}) => {
  const { lang, setLang } = useLanguageStore();

  return (
    <div
      className={`inline-flex items-center gap-1.5 p-1 bg-white/80 border border-[#cbe8ca] rounded-2xl shadow-2xs backdrop-blur-xs ${className}`}
      title={lang === 'vi' ? 'Chuyển sang Tiếng Anh' : 'Switch to Vietnamese'}
    >
      {!compact && (
        <span className="flex items-center gap-1 px-1.5 text-slate-400 text-xs font-semibold">
          <Globe className="w-3.5 h-3.5 text-[#174726]" />
        </span>
      )}

      <div className="flex items-center gap-0.5 bg-slate-100/90 rounded-xl p-0.5">
        <button
          type="button"
          onClick={() => setLang('en')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            lang === 'en'
              ? 'bg-white text-[#174726] shadow-xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="text-[11px]">🇬🇧</span>
          <span>EN</span>
        </button>

        <button
          type="button"
          onClick={() => setLang('vi')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            lang === 'vi'
              ? 'bg-white text-[#174726] shadow-xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="text-[11px]">🇻🇳</span>
          <span>VI</span>
        </button>
      </div>
    </div>
  );
};

export default LanguageSwitcher;
