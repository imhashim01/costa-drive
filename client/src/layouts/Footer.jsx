import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { useCookieConsent } from '../components/CookieConsent.jsx';
import { DEFAULT_BRAND, FacebookIcon, InstagramIcon, Logo, WhatsAppIcon } from '../components/ui/Icon.jsx';
import { mailHref, phoneLabel, telHref, whatsappHref } from '../utils/contact.js';
import { NAV } from './Header.jsx';

const linkCls = 'inline-flex min-h-10 items-center text-[15px] text-white/75 transition hover:text-gold';

export function Footer() {
  const { t, L } = useI18n();
  const { settings, services } = useSiteData();
  const { openSettings } = useCookieConsent();
  const tel = telHref(settings);
  const wa = whatsappHref(settings);
  const mail = mailHref(settings);
  const brand = settings?.company?.brandName || DEFAULT_BRAND;
  const social = settings?.social || {};

  return (
    <footer className="bg-navy text-white">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.3fr] lg:py-20">
        <div>
          <Logo name={brand} tagline={settings?.company?.tagline} />
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-white/60">{t('footer.text')}</p>
          <div className="mt-6 flex gap-2.5">
            {social.instagram && (
              <a href={social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid size-11 place-items-center rounded-full bg-white/[0.07] text-white/80 ring-1 ring-white/10 transition hover:bg-gold hover:text-navy">
                <InstagramIcon />
              </a>
            )}
            {social.facebook && (
              <a href={social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid size-11 place-items-center rounded-full bg-white/[0.07] text-white/80 ring-1 ring-white/10 transition hover:bg-gold hover:text-navy">
                <FacebookIcon />
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid size-11 place-items-center rounded-full bg-white/[0.07] text-white/80 ring-1 ring-white/10 transition hover:bg-gold hover:text-navy">
                <WhatsAppIcon />
              </a>
            )}
          </div>
        </div>

        <nav aria-label={t('footer.nav')}>
          <p className="mb-5 text-[13px] font-bold text-white/45">{t('footer.nav')}</p>
          <ul className="grid gap-0.5">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className={linkCls}>{t(n.key)}</Link>
              </li>
            ))}
            <li>
              <Link to="/valorar" className={linkCls}>{t('reviews.write')}</Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="mb-5 text-[13px] font-bold text-white/45">{t('footer.services')}</p>
          <ul className="grid gap-0.5">
            {services.slice(0, 6).map((s) => (
              <li key={s.id}>
                <Link to={`/servicios/${s.slug}`} className={linkCls}>{L(s.name)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-5 text-[13px] font-bold text-white/45">{t('footer.contact')}</p>
          <ul className="grid gap-1 text-[15px]">
            {tel && (
              <li>
                <a href={tel} className={`${linkCls} gap-3`}><Phone className="size-4 text-gold" aria-hidden="true" />{phoneLabel(settings)}</a>
              </li>
            )}
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noreferrer" className={`${linkCls} gap-3`}><WhatsAppIcon className="size-4 text-gold" />WhatsApp</a>
              </li>
            )}
            {mail && (
              <li>
                <a href={mail} className={`${linkCls} gap-3 break-all`}><Mail className="size-4 text-gold" aria-hidden="true" />{settings.contact.email}</a>
              </li>
            )}
            <li className="flex items-start gap-3 py-2 text-white/60">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              {settings?.company?.address || t('footer.addressPending')}
            </li>
            {!tel && !wa && <li className="text-[13px] text-white/45">{t('common.contactUnavailable')}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-7 text-[13.5px] text-white/50 lg:flex-row lg:items-center lg:justify-between">
          <p>
            © {new Date().getFullYear()} {settings?.company?.legalName || brand}. {t('footer.rights')}
          </p>
          <ul className="flex flex-wrap gap-x-6">
            <li><Link to="/aviso-legal" className="inline-flex min-h-10 items-center transition hover:text-gold">{t('footer.legal')}</Link></li>
            <li><Link to="/privacidad" className="inline-flex min-h-10 items-center transition hover:text-gold">{t('footer.privacy')}</Link></li>
            <li><Link to="/cookies" className="inline-flex min-h-10 items-center transition hover:text-gold">{t('footer.cookies')}</Link></li>
            <li><button type="button" onClick={openSettings} className="min-h-10 transition hover:text-gold">{t('footer.cookieSettings')}</button></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
