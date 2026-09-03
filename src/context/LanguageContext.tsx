import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language, TranslationKey, TranslationValues, getTranslation, isLanguageLoaded, loadLanguage, readStoredLanguage } from '../utils/translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey, values?: TranslationValues) => string;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'ar', // Default to Arabic as requested
  setLanguage: () => {},
  t: (key, values) => getTranslation('ar', key, values),
  isRtl: true,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  // Bumped once a dictionary arrives, so a language switched to mid-session repaints.
  const [, setDictionaryVersion] = useState(0);

  const setLanguage = (lang: Language) => {
    try { localStorage.setItem('leap_language', lang); } catch { /* storage unavailable */ }
    // Switch only once the copy is in hand: flipping first would paint one frame of raw
    // key names, which is worse than the fraction of a second this costs.
    if (isLanguageLoaded(lang)) { setLanguageState(lang); return; }
    void loadLanguage(lang).then(() => setLanguageState(lang));
  };

  // The entry point preloads the starting language, but a provider mounted in a test or
  // a story may not have one yet.
  useEffect(() => {
    if (isLanguageLoaded(language)) return;
    let cancelled = false;
    void loadLanguage(language).then(() => { if (!cancelled) setDictionaryVersion(version => version + 1); });
    return () => { cancelled = true; };
  }, [language]);

  const isRtl = language === 'ar';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', language);
    root.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    if (isRtl) {
      root.classList.add('rtl');
      root.classList.remove('ltr');
    } else {
      root.classList.add('ltr');
      root.classList.remove('rtl');
    }
  }, [language, isRtl]);

  const t = (key: TranslationKey, values?: TranslationValues): string => {
    return getTranslation(language, key, values);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRtl }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
