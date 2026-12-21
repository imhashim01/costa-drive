import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { Header } from './Header.jsx';
import { Footer } from './Footer.jsx';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { WhatsAppIcon } from '../components/ui/Icon.jsx';
import { phoneLabel, telHref, whatsappHref } from '../utils/contact.js';

function FloatingContact() {
  const { t } = useI18n();
  const { settings } = useSiteData();
  const tel = telHref(settings);
  const wa = whatsappHref(settings, t('contact.whatsappText'));
  if (!tel && !wa) return null;
  return (
    <div className="fixed right-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-3 sm:right-6 sm:bottom-6">
      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${phoneLabel(settings)}`} className="grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-float ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 active:scale-95">
          <WhatsAppIcon className="size-6" />
        </a>
      )}
      {tel && (
        <a href={tel} aria-label={`${t('nav.call')} ${phoneLabel(settings)}`} className="relative grid size-14 place-items-center rounded-full bg-gold text-navy shadow-float ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 active:scale-95">
          <span className="absolute inset-0 animate-ping rounded-full bg-gold/40 [animation-duration:2.4s]" />
          <Phone className="relative size-6" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function PublicLayout() {
  const { t } = useI18n();
  return (
    <>
      <a href="#main" className="skip-link">{t('nav.skip')}</a>
      <ScrollToTop />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer />
      <FloatingContact />
    </>
  );
}

/** Navy band used at the top of inner pages so the transparent header reads like on the home hero. */
export function PageHero({ eyebrow, title, text, children }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy pt-36 pb-20 md:pt-40 md:pb-24">
      <div className="pointer-events-none absolute -top-40 -right-40 -z-10 size-[520px] rounded-full bg-gold/10 blur-3xl" />
      <div className="container-x">
        {eyebrow && (
          <p className="mb-4 inline-flex items-center gap-2.5 text-[14px] font-bold text-gold">
            <span className="h-px w-7 bg-current" />
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-3xl text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-white md:text-[56px]">{title}</h1>
        {text && <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/75 sm:text-[19px]">{text}</p>}
        {children}
      </div>
    </section>
  );
}
