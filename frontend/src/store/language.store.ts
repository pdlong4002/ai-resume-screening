import { create } from 'zustand';
import { translations, type Language, type Translations } from '../locales';

const LANGUAGE_STORAGE_KEY = 'screenly_language';

export interface LanguageState {
  lang: Language;
  t: Translations;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const getInitialLanguage = (): Language => {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') {
      return saved;
    }
  } catch {
    // fallback if localStorage not accessible
  }
  return 'en';
};

const initialLang = getInitialLanguage();

export const useLanguageStore = create<LanguageState>((set) => ({
  lang: initialLang,
  t: translations[initialLang],

  setLang: (lang: Language) => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    set({
      lang,
      t: translations[lang],
    });
  },

  toggleLang: () => {
    set((state) => {
      const nextLang: Language = state.lang === 'en' ? 'vi' : 'en';
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
      } catch {
        // ignore
      }
      return {
        lang: nextLang,
        t: translations[nextLang],
      };
    });
  },
}));
