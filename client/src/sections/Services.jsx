import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, Luggage, Plane } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Reveal, SectionHeading, SmartImage } from '../components/ui/Media.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States.jsx';

// Bento layout from the prototype (12-column spans that repeat).
const SPANS = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-5', 'lg:col-span-7', 'lg:col-span-6', 'lg:col-span-6'];

export function ServiceCard({ service, span = '' }) {
  const { t, L } = useI18n();
  return (
    <Reveal className={span} y={36}>
      <Link
        to={`/servicios/${service.slug}`}
        className="group relative flex h-[340px] w-full flex-col justify-end overflow-hidden rounded-[24px] text-left lg:h-[380px]"
        aria-label={`${L(service.name)}: ${t('common.learnMore')}`}
      >
        <SmartImage src={service.image} alt="" wrapperClassName="!absolute inset-0" className="transition-transform duration-[1.2s] ease-out group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-navy/5 transition-opacity duration-500 group-hover:opacity-95" />
        <span className="absolute top-5 left-5 grid size-12 place-items-center rounded-2xl bg-white/12 text-white ring-1 ring-white/20 backdrop-blur-md">
          <Icon name={service.icon} className="size-[22px]" strokeWidth={1.8} />
        </span>
        <span className="absolute top-5 right-5 grid size-11 place-items-center rounded-full bg-gold text-navy opacity-0 transition-all duration-500 group-hover:rotate-45 group-hover:opacity-100 max-lg:opacity-100">
          <ArrowUpRight className="size-5" aria-hidden="true" />
        </span>
        <div className="relative p-6 md:p-7">
          <h3 className="text-[23px] leading-tight font-extrabold text-white md:text-[26px]">{L(service.name)}</h3>
          {L(service.summary) && <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/75">{L(service.summary)}</p>}
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-gold">
            {t('common.learnMore')}
            <span className="inline-block h-px w-0 bg-gold transition-all duration-500 group-hover:w-8" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}

export function ServicesGrid({ withHeading = true, exclude }) {
  const { t } = useI18n();
  const { services, loading, errors, reload } = useSiteData();
  const list = exclude ? services.filter((s) => s.slug !== exclude) : services;
  return (
    <section id="servicios" className="bg-mist py-20 md:py-28">
      <div className="container-x">
        {withHeading && (
          <div className="mb-12 md:mb-16">
            <SectionHeading eyebrow={t('services.eyebrow')} title={t('services.title')} text={t('services.text')} />
          </div>
        )}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            {SPANS.slice(0, 4).map((s, i) => <Skeleton key={i} className={`h-[340px] ${s}`} />)}
          </div>
        ) : errors.services ? (
          <ErrorState message={t('common.error')} onRetry={reload} retryLabel={t('common.retry')} />
        ) : list.length === 0 ? (
          <EmptyState message={t('services.empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            {list.map((s, i) => <ServiceCard key={s.id} service={s} span={SPANS[i % SPANS.length]} />)}
          </div>
        )}
      </div>
    </section>
  );
}

/** "Viaja sin preocupaciones" airport feature block from the prototype; links to the airport service if it exists. */
export function AirportFeature() {
  const { t, L } = useI18n();
  const { services } = useSiteData();
  const airport = services.find((s) => s.icon === 'plane') || null;
  const features = airport?.features?.map((f) => L(f)).filter(Boolean) || [];
  return (
    <section className="overflow-hidden bg-white py-20 md:py-28">
      <div className="container-x grid items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] sm:aspect-[5/4] lg:aspect-[4/5]">
            <SmartImage src="/images/airport-feature.jpg" alt="" wrapperClassName="absolute inset-0" />
          </div>
          <div className="absolute right-4 -bottom-6 left-4 flex items-center gap-4 rounded-2xl bg-white p-4 shadow-float sm:right-8 sm:left-auto sm:w-[310px] lg:-right-10">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy text-gold">
              <Plane className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[15px] font-extrabold text-navy">{t('airport.badge')}</span>
              <span className="text-[13.5px] text-muted">{t('airport.badgeSub')}</span>
            </span>
          </div>
          <div className="absolute top-6 left-6 hidden items-center gap-2 rounded-full bg-navy/80 px-4 py-2 text-[13px] font-bold text-white backdrop-blur-md sm:flex">
            <Luggage className="size-4" aria-hidden="true" /> {t('airport.eyebrow')}
          </div>
        </Reveal>
        <div className="pt-6 lg:pt-0">
          <SectionHeading eyebrow={t('airport.eyebrow')} title={t('airport.title')} text={t('airport.text')} />
          {features.length > 0 && (
            <Reveal>
              <ul className="mt-8 grid gap-3.5">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[16px] text-navy">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gold-100">
                      <Check className="size-3.5 text-navy" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
          <Button variant="navy" to={airport ? `/servicios/${airport.slug}` : '/reservar'} className="mt-8">
            {t('airport.cta')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
