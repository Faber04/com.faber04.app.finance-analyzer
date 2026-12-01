// Tipi del sistema i18n — ex i18n/context.ts

export type Lang = 'en' | 'it';

export interface I18nContextValue {
  lang: Lang;
  locale: string; // es. 'en-US' / 'it-IT' per toLocaleDateString
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}
