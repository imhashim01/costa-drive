import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import es from './locales/es.js';
import ca from './locales/ca.js';
import en from './locales/en.js';
import fr from './locales/fr.js';
import nl from './locales/nl.js';
import de from './locales/de.js';
import ru from './locales/ru.js';
import zh from './locales/zh.js';
import { storage } from '../utils/storage.js';

export const LOCALES = [
  { code: 'es', short: 'ES', dict: es },
  { code: 'ca', short: 'CA', dict: ca },
  { code: 'en', short: 'EN', dict: en },
  { code: 'fr', short: 'FR', dict: fr },
  { code: 'de', short: 'DE', dict: de },
  { code: 'ru', short: 'RU', dict: ru },
  { code: 'nl', short: 'NL', dict: nl },
  { code: 'zh', short: 'ZH', dict: zh },
];
const DICTS = Object.fromEntries(LOCALES.map((l) => [l.code, l.dict]));
const KEY = 'cd_lang';

function initialLang() {
  const saved = storage.get(KEY);
  if (saved && DICTS[saved]) return saved;
  return 'es'; // Spanish is the default language of the site
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((code) => {
    if (!DICTS[code]) return;
    setLangState(code);
    storage.set(KEY, code); // strictly-necessary preference
  }, []);

  const t = useCallback(
    (key, vars) => {
      let s = DICTS[lang]?.[key] ?? es[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );

  /** Like t() but lets placeholders be React nodes: tRich('booking.privacy', { link: <Link …/> }) */
  const tRich = useCallback(
    (key, nodes) => {
      const s = DICTS[lang]?.[key] ?? es[key] ?? key;
      return s.split(/(\{\w+\})/g).map((part, i) => {
        const m = /^\{(\w+)\}$/.exec(part);
        return <Fragment key={i}>{m && nodes[m[1]] !== undefined ? nodes[m[1]] : part}</Fragment>;
      });
    },
    [lang],
  );

  /** Picks the current language from a { es, ca, en, … } object. Chinese falls back to English, the rest to Spanish. */
  const L = useCallback((obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || (lang === 'zh' ? obj.en : '') || obj.es || '';
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t, tRich, L }), [lang, setLang, t, tRich, L]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
