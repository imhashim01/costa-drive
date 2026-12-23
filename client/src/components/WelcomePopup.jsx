import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarCheck, Phone, X } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { WhatsAppIcon } from './ui/Icon.jsx';
import { phoneLabel, telHref, whatsappHref } from '../utils/contact.js';

const KEY = 'ts_welcome_seen';
// Pages where the popup would get in the way (the visitor is already booking, reviewing or reading legal text).
const SKIP = ['/reservar', '/reserva', '/valorar', '/privacidad', '/cookies', '/aviso-legal'];

function seen() {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * "Need a taxi?" popup shown automatically shortly after someone opens the site (client request),
 * once per visit. Closes with ✕, the Escape key or a tap outside; any choice also closes it.
 */
export function WelcomePopup() {
  const { t } = useI18n();
  const { settings } = useSiteData();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const cardRef = useRef(null);
  const tel = telHref(settings);
  const wa = whatsappHref(settings, t('contact.whatsappText'));

  useEffect(() => {
    if (open || seen() || !settings || (!tel && !wa) || SKIP.some((p) => pathname.startsWith(p))) return undefined;
    const id = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(id);
  }, [settings, tel, wa, pathname, open]);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* private mode: it may show again on the next visit, which is fine */
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    cardRef.current?.querySelector('a, button')?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const f = [...(cardRef.current?.querySelectorAll('a, button') || [])];
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-navy/45 p-5 backdrop-blur-[2px] animate-[fadeIn_.25s_ease-out]" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={cardRef} role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="w-full max-w-sm overflow-hidden rounded-[28px] bg-white shadow-float animate-[popIn_.3s_cubic-bezier(.22,1,.36,1)]">
        <div className="relative bg-navy px-6 pt-6 pb-5 text-white">
          <button type="button" onClick={close} aria-label={t('popup.close')} className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">
            <X className="size-5" aria-hidden="true" />
          </button>
          <p id="welcome-title" className="pr-12 text-[26px] leading-tight font-extrabold">{t('popup.title')}</p>
          <p className="mt-1.5 text-[15px] text-white/75">{t('popup.text')}</p>
        </div>
        <div className="grid gap-3 p-5">
          {tel && (
            <a href={tel} onClick={close} className="flex min-h-14 items-center gap-3 rounded-2xl bg-gold px-5 text-[16.5px] font-extrabold text-navy transition hover:brightness-105">
              <Phone className="size-5 shrink-0" aria-hidden="true" />
              <span>
                {t('mobileBar.call')} <span translate="no" className="whitespace-nowrap">· {phoneLabel(settings)}</span>
              </span>
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" onClick={close} className="flex min-h-14 items-center gap-3 rounded-2xl bg-[#25D366] px-5 text-[16.5px] font-extrabold text-white transition hover:brightness-105">
              <WhatsAppIcon className="size-5 shrink-0" /> WhatsApp
            </a>
          )}
          <Link to="/reservar" onClick={close} className="flex min-h-14 items-center gap-3 rounded-2xl bg-mist px-5 text-[16.5px] font-extrabold text-navy transition hover:bg-line">
            <CalendarCheck className="size-5 shrink-0" aria-hidden="true" /> {t('popup.book')}
          </Link>
        </div>
      </div>
    </div>
  );
}
