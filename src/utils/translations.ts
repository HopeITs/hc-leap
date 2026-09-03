import type { TranslationKey } from '../locales/en';

export type Language = 'en' | 'ar';
export type { TranslationKey };

/** Values substituted into a message's {placeholders}. */
export type TranslationValues = Record<string, string | number>;

/**
 * Where the copy lives.
 *
 * `src/locales/en.ts` and `src/locales/ar.ts` hold one key per line, so a wording change
 * is a one-line edit in one file rather than a hunt through JSX. English defines the key
 * set; Arabic is typed as a complete map of it, so a missing translation is a build error
 * instead of an English sentence surfacing in an Arabic screen.
 *
 * They are loaded through `import()` rather than a plain import for one reason: together
 * they are about 200 kB, nobody reads both at once, and a static import puts both in the
 * entry chunk, which pushed it past this project's chunk budget. Each language is its own
 * chunk now, and only the chosen one is fetched.
 */
const loaders: Record<Language, () => Promise<Record<string, string>>> = {
  en: () => import('../locales/en').then(module => module.en),
  ar: () => import('../locales/ar').then(module => module.ar),
};

const dictionaries = new Map<Language, Record<string, string>>();

/**
 * Fetches one language's dictionary, once.
 *
 * The entry point awaits this before mounting, so the first paint already has its copy;
 * `setLanguage` awaits it again before switching. Both calls after the first are free.
 */
export const loadLanguage = async (lang: Language): Promise<void> => {
  if (!dictionaries.has(lang)) dictionaries.set(lang, await loaders[lang]());
};

export const isLanguageLoaded = (lang: Language): boolean => dictionaries.has(lang);

/**
 * Fills {name} placeholders from `values`.
 *
 * A placeholder with no matching value is left as written rather than replaced with
 * "undefined": the literal `{count}` on screen names the key and the value that is
 * missing, which is what somebody debugging it needs to see.
 */
const interpolate = (message: string, values?: TranslationValues): string =>
  values ? message.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole)) : message;

/**
 * Looks up one message.
 *
 * Falls back to English when a key is somehow missing at runtime, and to the key itself
 * when even that is absent — a visible key name is a bug report; a blank space is not.
 */
export const getTranslation = (lang: Language, key: TranslationKey, values?: TranslationValues): string => {
  const message = dictionaries.get(lang)?.[key] ?? dictionaries.get('en')?.[key] ?? key;
  return interpolate(message, values);
};

/** The language this browser last chose. Storage can throw when the browser blocks it. */
export const readStoredLanguage = (): Language => {
  try {
    const saved = localStorage.getItem('leap_language');
    if (saved === 'en' || saved === 'ar') return saved;
  } catch { /* storage unavailable */ }
  return 'ar';
};
