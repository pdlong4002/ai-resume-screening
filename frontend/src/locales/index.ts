import { en, type Translations } from './en';
import { vi } from './vi';

export { en, vi };
export type { Translations };

export type Language = 'en' | 'vi';

export const translations: Record<Language, Translations> = {
  en,
  vi,
};
