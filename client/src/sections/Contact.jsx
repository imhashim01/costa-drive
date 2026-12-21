import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { SectionHeading, SmartImage, Reveal } from '../components/ui/Media.jsx';
import { Button } from '../components/ui/Button.jsx';
import { WhatsAppIcon } from '../components/ui/Icon.jsx';
import { mailHref, phoneLabel, telHref, whatsappHref } from '../utils/contact.js';

export function BookingCta() {
  const { t } = useI18n();
  const { settings } = useSiteData();
  const tel = telHref(settings);
  const wa = whatsappHref(settings, t('contact.whatsappText'));
  return (
    <section id="reservar" className="relative isolate overflow-hidden bg-navy py-24 md:py-32">
      <div className="absolute inset-0 -z-10">
        <SmartImage src="/images/cta.jpg" alt="" wrapperClassName="size-full" />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/80 to-navy/30" />
      <div className="container-x flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
        <SectionHeading eyebrow={t('cta.eyebrow')} title={t('cta.title')} text={t('cta.text')} light />
        <Reveal className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
          <Button to="/reservar" className="!min-h-14 !px-8 text-[16px]">
            {t('cta.book')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
          <div className="flex gap-3">
            {tel && <Button href={tel} variant="ghostLight" className="!min-h-14 flex-1"><Phone className="size-4" aria-hidden="true" /> {t('common.call')}</Button>}
            {wa && <Button href={wa} target="_blank" rel="noreferrer" variant="ghostLight" className="!min-h-14 flex-1"><WhatsAppIcon /> WhatsApp</Button>}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ContactRow({ href, icon, label, value, external }) {
  const Comp = href ? 'a' : 'div';
  return (
    <Comp
      {...(href ? { href, ...(external ? { target: '_blank', rel: 'noreferrer' } : {}) } : {})}
      className={`group flex min-w-0 items-center gap-4 rounded-2xl border border-line p-4 transition ${href ? 'hover:border-navy hover:bg-mist' : ''}`}
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy text-gold transition group-hover:bg-gold group-hover:text-navy">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-muted">{label}</span>
        <span className="block truncate text-[17px] font-extrabold text-navy">{value}</span>
      </span>
    </Comp>
  );
}

/** Contact is by phone and WhatsApp (client requirement); email/address only if configured. */
export function ContactSection({ withHeading = true }) {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  const tel = telHref(settings);
  const wa = whatsappHref(settings, t('contact.whatsappText'));
  const mail = mailHref(settings);
  const hours = settings?.contact?.available24h ? '24 h · 365' : L(settings?.contact?.openingHours);
  return (
    <section id="contacto" className="bg-white py-20 md:py-28">
      <div className="container-x grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
        <div>{withHeading && <SectionHeading eyebrow={t('contact.eyebrow')} title={t('contact.title')} text={t('contact.text')} />}</div>
        <Reveal className="grid content-start gap-3">
          {tel && <ContactRow href={tel} icon={<Phone className="size-5" aria-hidden="true" />} label={t('contact.phone')} value={phoneLabel(settings)} />}
          {wa && <ContactRow href={wa} external icon={<WhatsAppIcon className="size-5" />} label="WhatsApp" value={t('contact.writeWhatsapp')} />}
          {mail && <ContactRow href={mail} icon={<Mail className="size-5" aria-hidden="true" />} label={t('contact.email')} value={settings.contact.email} />}
          {hours && <ContactRow icon={<Clock className="size-5" aria-hidden="true" />} label={t('contact.hours')} value={hours} />}
          {settings?.company?.address && <ContactRow icon={<MapPin className="size-5" aria-hidden="true" />} label={t('contact.address')} value={settings.company.address} />}
          {!tel && !wa && <p className="rounded-2xl bg-gold-100 p-4 text-[14px] text-navy">{t('common.contactUnavailable')}</p>}
        </Reveal>
      </div>
    </section>
  );
}
