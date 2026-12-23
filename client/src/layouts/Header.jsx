import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { LOCALES, useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { DEFAULT_BRAND, Logo, WhatsAppIcon } from '../components/ui/Icon.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Flag } from '../components/ui/Flag.jsx';
import { phoneLabel, telHref, whatsappHref } from '../utils/contact.js';

export const NAV = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/servicios', key: 'nav.services' },
  { to: '/tarifas', key: 'nav.pricing' },
  { to: '/flota', key: 'nav.fleet' },
  { to: '/nosotros', key: 'nav.about' },
  { to: '/contacto', key: 'nav.contact' },
];

function LanguageSwitcher({ solid }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const current = LOCALES.find((l) => l.code === lang);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('nav.language')}: ${current.dict['lang.name']}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        // Outlined on phones so the language choice is obvious at first glance (client request).
        className={`flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-bold transition sm:border-transparent ${solid ? 'border-line text-navy hover:bg-mist' : 'border-white/35 text-white hover:bg-white/10'}`}
      >
        <Flag code={current.code} />
        <span translate="no">{current.short}</span>
        <ChevronDown className={`size-3.5 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <ul role="listbox" aria-label={t('nav.language')} className="absolute right-0 z-10 mt-2 w-52 overflow-hidden rounded-2xl bg-white p-1.5 shadow-float ring-1 ring-line">
          {LOCALES.map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === lang}>
              <button
                type="button"
                lang={l.code}
                translate="no"
                onClick={() => {
                  setLang(l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold ${l.code === lang ? 'bg-mist text-navy' : 'text-navy/80 hover:bg-mist'}`}
              >
                <Flag code={l.code} />
                <span className="flex-1">{l.dict['lang.name']}</span>
                <span className="text-xs text-muted">{l.short}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Header() {
  const { t } = useI18n();
  const { settings } = useSiteData();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const tel = telHref(settings);
  const wa = whatsappHref(settings);
  const solid = scrolled;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid ? 'bg-white/95 shadow-[0_1px_0_#e4e8ee] backdrop-blur-md' : 'bg-transparent'}`}>
      <nav className={`container-x flex items-center justify-between gap-4 transition-all duration-500 ${solid ? 'h-[72px]' : 'h-[84px]'}`} aria-label={t('nav.main')}>
        <Link to="/" aria-label={t('nav.home')} className="flex min-h-11 items-center">
          <Logo light={!solid} name={settings?.company?.brandName || DEFAULT_BRAND} tagline={settings?.company?.tagline} />
        </Link>

        <ul className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative rounded-full px-2.5 py-2 text-[14px] font-semibold whitespace-nowrap transition xl:px-3 xl:text-[14.5px] ${
                    solid ? (isActive ? 'text-navy' : 'text-navy/70 hover:text-navy') : isActive ? 'text-white' : 'text-white/80 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {t(item.key)}
                    {isActive && <span className="absolute -bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-gold" />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher solid={solid} />
          {tel && (
            <a href={tel} aria-label={`${t('nav.call')} ${phoneLabel(settings)}`} className={`hidden items-center gap-2 rounded-full px-2 py-2 text-sm font-bold whitespace-nowrap xl:flex ${solid ? 'text-navy' : 'text-white'}`}>
              <span className={`grid size-8 place-items-center rounded-full ${solid ? 'bg-mist' : 'bg-white/15'}`}>
                <Phone className="size-3.5" aria-hidden="true" />
              </span>
              <span className="hidden 2xl:inline">{phoneLabel(settings)}</span>
            </a>
          )}
          <Button to="/reservar" className="!min-h-11 !px-5 max-sm:!hidden">{t('nav.book')}</Button>
          <button
            type="button"
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className={`grid size-11 place-items-center rounded-full transition lg:hidden ${solid ? 'text-navy hover:bg-mist' : 'text-white hover:bg-white/10'}`}
          >
            {menuOpen ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-x-0 top-0 -z-10 h-svh overflow-y-auto bg-navy px-5 pt-24 pb-10 lg:hidden"
          >
            <ul className="grid gap-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={({ isActive }) => `flex min-h-14 items-center rounded-2xl px-4 text-[22px] font-extrabold ${isActive ? 'bg-white/10 text-gold' : 'text-white'}`}>
                    {t(item.key)}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-8 grid gap-3">
              <Button to="/reservar" className="w-full !min-h-14">{t('nav.book')}</Button>
              <div className="grid grid-cols-2 gap-3">
                {tel && <Button href={tel} variant="ghostLight" className="!min-h-14"><Phone className="size-4" aria-hidden="true" /> {t('common.call')}</Button>}
                {wa && <Button href={wa} target="_blank" rel="noreferrer" variant="ghostLight" className="!min-h-14"><WhatsAppIcon /> WhatsApp</Button>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
