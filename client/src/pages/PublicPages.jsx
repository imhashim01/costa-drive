import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Gauge, Phone } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Seo, businessJsonLd } from '../components/Seo.jsx';
import { PageHero } from '../layouts/PublicLayout.jsx';
import { Hero } from '../sections/Hero.jsx';
import { QuickBooking } from '../sections/QuickBooking.jsx';
import { AirportFeature, ServicesGrid } from '../sections/Services.jsx';
import { FareEstimator, FareTable, PricingSection } from '../sections/Pricing.jsx';
import { FleetSection } from '../sections/Fleet.jsx';
import { AboutSection, DestinationsSection, TestimonialsSection, ZonesSection } from '../sections/About.jsx';
import { BookingCta, ContactSection } from '../sections/Contact.jsx';
import { Button } from '../components/ui/Button.jsx';
import { SmartImage, Reveal } from '../components/ui/Media.jsx';
import { Icon, WhatsAppIcon } from '../components/ui/Icon.jsx';
import { ErrorState, Spinner } from '../components/ui/States.jsx';
import { publicApi } from '../services/publicApi.js';
import { toApiError } from '../services/api.js';
import { SITE_URL } from '../config/site.js';
import { telHref, whatsappHref } from '../utils/contact.js';

export function HomePage() {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  return (
    <>
      <Seo title={t('seo.home')} jsonLd={businessJsonLd(settings, L)} />
      <Hero />
      <QuickBooking />
      <ServicesGrid />
      <AirportFeature />
      <PricingSection />
      <FleetSection />
      <AboutSection />
      <ZonesSection />
      <DestinationsSection />
      <TestimonialsSection />
      <BookingCta />
      <ContactSection />
    </>
  );
}

export function ServicesPage() {
  const { t } = useI18n();
  return (
    <>
      <Seo title={t('seo.services')} description={t('services.text')} />
      <PageHero eyebrow={t('services.eyebrow')} title={t('services.title')} text={t('services.text')} />
      <ServicesGrid withHeading={false} />
      <AirportFeature />
      <BookingCta />
    </>
  );
}

export function ServiceDetailPage() {
  const { slug } = useParams();
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  const [state, setState] = useState({ loading: true, item: null, error: null });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, item: null, error: null });
    publicApi
      .service(slug)
      .then((item) => alive && setState({ loading: false, item, error: null }))
      .catch((e) => alive && setState({ loading: false, item: null, error: toApiError(e) }));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (state.loading) return <div className="pt-40"><Spinner label={t('common.loading')} /></div>;
  if (state.error?.status === 404) return <NotFoundPage />;
  if (state.error) return <div className="container-x pt-40 pb-20"><ErrorState message={t('common.error')} onRetry={() => window.location.reload()} retryLabel={t('common.retry')} /></div>;

  const s = state.item;
  const tel = telHref(settings);
  const wa = whatsappHref(settings, `${t('contact.whatsappText')} (${L(s.name)})`);
  const description = L(s.description) || L(s.summary);
  const base = settings?.seo?.siteUrl || SITE_URL;
  return (
    <>
      <Seo
        title={L(s.name)}
        description={L(s.summary)}
        image={s.image || undefined}
        jsonLd={{ '@context': 'https://schema.org', '@type': 'Service', serviceType: L(s.name), description: L(s.summary), provider: { '@type': 'TaxiService', name: settings?.company?.brandName || 'Taxi Selva', url: base }, url: `${base}/servicios/${s.slug}` }}
      />
      <section className="relative isolate overflow-hidden bg-navy pt-36 pb-20 md:pt-44 md:pb-28">
        <div className="absolute inset-0 -z-10">
          <SmartImage src={s.image} alt="" eager wrapperClassName="size-full" className="opacity-60" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/80 to-navy/30" />
        <div className="container-x">
          <Link to="/servicios" className="mb-6 inline-flex min-h-10 items-center gap-2 text-[14px] font-bold text-white/80 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden="true" /> {t('nav.services')}
          </Link>
          <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-white/12 text-gold ring-1 ring-white/20 backdrop-blur-md">
            <Icon name={s.icon} className="size-6" />
          </span>
          <h1 className="max-w-3xl text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-white md:text-[56px]">{L(s.name)}</h1>
          {L(s.summary) && <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/80 sm:text-[19px]">{L(s.summary)}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button to={`/reservar?service=${s.slug}`}>
              {t('services.bookThis')} <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            {tel && <Button href={tel} variant="ghostLight"><Phone className="size-4" aria-hidden="true" /> {t('common.callUs')}</Button>}
            {wa && <Button href={wa} target="_blank" rel="noreferrer" variant="ghostLight"><WhatsAppIcon /> WhatsApp</Button>}
          </div>
        </div>
      </section>
      <section className="bg-white py-16 md:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <Reveal>
            {description && <div className="prose-cd max-w-2xl whitespace-pre-line text-[17px]"><p>{description}</p></div>}
            {s.isDemo && <p className="mt-6 text-[13px] text-muted">{t('common.demoContent')}</p>}
          </Reveal>
          {s.features?.length > 0 && (
            <Reveal className="rounded-[24px] bg-mist p-7">
              <h2 className="text-[20px] font-extrabold text-navy">{t('services.included')}</h2>
              <ul className="mt-5 grid gap-3.5">
                {s.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 text-[16px] text-navy">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gold-100">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {L(f)}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </div>
      </section>
      <div className="bg-mist pt-16">
        <div className="container-x"><h2 className="text-[28px] font-extrabold text-navy">{t('services.other')}</h2></div>
        <ServicesGrid withHeading={false} exclude={s.slug} />
      </div>
    </>
  );
}

export function FleetPage() {
  const { t } = useI18n();
  return (
    <>
      <Seo title={t('seo.fleet')} description={t('fleet.text')} />
      <PageHero eyebrow={t('fleet.eyebrow')} title={t('fleet.title')} text={t('fleet.text')} />
      <FleetSection withHeading={false} />
      <BookingCta />
    </>
  );
}

export function PricingPage() {
  const { t } = useI18n();
  const { pricing } = useSiteData();
  const meter = (pricing?.fareMode || 'meter') === 'meter';
  return (
    <>
      <Seo title={t('seo.pricing')} description={t('pricing.text')} />
      <PageHero eyebrow={t('pricing.eyebrow')} title={t('pricing.title')} text={t('pricing.text')} />
      <section className="bg-white py-16 md:py-20">
        <div className="container-x max-w-4xl">
          {meter ? (
            <div className="flex gap-5 rounded-[28px] bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-navy text-gold">
                <Gauge className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[22px] font-extrabold text-navy">{t('fare.meter')}</h2>
                <p className="mt-2 text-[16px] leading-relaxed text-muted">{t('fare.meterNote')}</p>
              </div>
            </div>
          ) : (
            <FareEstimator />
          )}
        </div>
      </section>
      <FareTable />
      <PricingSection withHeading={false} />
      <BookingCta />
    </>
  );
}

export function AboutPage() {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  return (
    <>
      <Seo title={t('seo.about')} description={L(settings?.about?.text)?.slice(0, 160)} />
      <PageHero eyebrow={t('about.eyebrow')} title={t('about.title')} />
      <AboutSection />
      <ZonesSection />
      <DestinationsSection />
      <TestimonialsSection />
      <BookingCta />
    </>
  );
}

export function ContactPage() {
  const { t } = useI18n();
  return (
    <>
      <Seo title={t('seo.contact')} description={t('contact.text')} />
      <PageHero eyebrow={t('contact.eyebrow')} title={t('contact.title')} text={t('contact.text')} />
      <ContactSection withHeading={false} />
      <ZonesSection />
    </>
  );
}

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <>
      <Seo title={t('notFound.title')} noindex />
      <PageHero eyebrow="404" title={t('notFound.title')} text={t('notFound.text')}>
        <Button to="/" className="mt-8">{t('notFound.home')}</Button>
      </PageHero>
    </>
  );
}
