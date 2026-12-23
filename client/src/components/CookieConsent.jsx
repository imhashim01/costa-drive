import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { storage } from '../utils/storage.js';
import { Modal } from './ui/Overlay.jsx';
import { Button } from './ui/Button.jsx';

// Consent record kept in localStorage (a strictly-necessary preference). Bump VERSION when
// categories change so visitors are asked again.
const KEY = 'cd_cookie_consent';
const VERSION = 1;

const ConsentContext = createContext(null);

export function CookieConsentProvider({ children }) {
  const [consent, setConsent] = useState(() => {
    const c = storage.getJSON(KEY);
    return c?.v === VERSION ? c : null;
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const save = useCallback((prefs) => {
    const record = { v: VERSION, necessary: true, analytics: Boolean(prefs.analytics), marketing: Boolean(prefs.marketing), at: new Date().toISOString() };
    storage.setJSON(KEY, record);
    setConsent(record);
    setSettingsOpen(false);
  }, []);

  // Hook for future analytics: load scripts ONLY when consent.analytics is true.
  useEffect(() => {
    if (consent?.analytics) {
      // e.g. loadAnalytics();  — no analytics provider is installed in this project.
    }
  }, [consent]);

  const value = useMemo(() => ({ consent, save, openSettings: () => setSettingsOpen(true) }), [consent, save]);
  return (
    <ConsentContext.Provider value={value}>
      {children}
      <CookieBanner show={!consent && !settingsOpen} onAccept={() => save({ analytics: true, marketing: true })} onReject={() => save({})} onConfigure={() => setSettingsOpen(true)} />
      <CookieSettings open={settingsOpen} initial={consent} onSave={save} onClose={() => setSettingsOpen(false)} />
    </ConsentContext.Provider>
  );
}

export const useCookieConsent = () => useContext(ConsentContext);

function CookieBanner({ show, onAccept, onReject, onConfigure }) {
  const { t } = useI18n();
  if (!show) return null;
  return (
    <div role="region" aria-label={t('cookies.title')} className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] sm:inset-x-auto sm:left-6 lg:bottom-6 sm:max-w-md">
      <div className="rounded-[20px] bg-white p-5 shadow-float ring-1 ring-line">
        <p className="flex items-center gap-2 font-extrabold text-navy">
          <Cookie className="size-5 text-gold-600" aria-hidden="true" /> {t('cookies.title')}
        </p>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          {t('cookies.text')}{' '}
          <Link to="/cookies" className="font-semibold text-navy underline underline-offset-2">{t('cookies.more')}</Link>
        </p>
        {/* Equal prominence for accept and reject, as required by the AEPD guidance. */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="navy" onClick={onReject} className="!min-h-11 !px-3 !text-[14px]">{t('cookies.rejectAll')}</Button>
          <Button variant="navy" onClick={onAccept} className="!min-h-11 !px-3 !text-[14px]">{t('cookies.acceptAll')}</Button>
        </div>
        <button type="button" onClick={onConfigure} className="mt-2 min-h-10 w-full text-[14px] font-bold text-navy underline underline-offset-2">
          {t('cookies.configure')}
        </button>
      </div>
    </div>
  );
}

function CookieSettings({ open, initial, onSave, onClose }) {
  const { t } = useI18n();
  const [prefs, setPrefs] = useState({ analytics: false, marketing: false });
  useEffect(() => {
    if (open) setPrefs({ analytics: Boolean(initial?.analytics), marketing: Boolean(initial?.marketing) });
  }, [open, initial]);

  const Row = ({ id, title, text, checked, disabled, onChange }) => (
    <div className="flex items-start justify-between gap-4 border-b border-line py-4 last:border-0">
      <div>
        <label htmlFor={id} className="font-extrabold text-navy">{title}</label>
        <p className="mt-1 text-[14px] text-muted">{text}</p>
      </div>
      <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={onChange} className="mt-1 size-5 accent-navy" />
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('cookies.title')}
      size="sm"
      footer={<Button variant="navy" onClick={() => onSave(prefs)} className="!min-h-11">{t('cookies.save')}</Button>}
    >
      <Row id="ck-nec" title={t('cookies.necessary')} text={t('cookies.necessaryText')} checked disabled onChange={() => {}} />
      <Row id="ck-an" title={t('cookies.analytics')} text={t('cookies.analyticsText')} checked={prefs.analytics} onChange={(e) => setPrefs((p) => ({ ...p, analytics: e.target.checked }))} />
      <Row id="ck-mk" title={t('cookies.marketing')} text={t('cookies.marketingText')} checked={prefs.marketing} onChange={(e) => setPrefs((p) => ({ ...p, marketing: e.target.checked }))} />
    </Modal>
  );
}
