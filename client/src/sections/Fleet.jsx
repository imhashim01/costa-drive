import { ArrowRight, Check, Luggage, Users } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Reveal, SectionHeading, SmartImage } from '../components/ui/Media.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States.jsx';

export function VehicleCard({ vehicle }) {
  const { t, L } = useI18n();
  const cap = t('common.upToPassengers', { n: vehicle.passengerCapacity });
  return (
    <Reveal y={36}>
      <article className="group h-full overflow-hidden rounded-[28px] bg-mist">
        <div className="relative">
          <div className="relative aspect-[16/10] overflow-hidden">
            <SmartImage src={vehicle.image} alt={L(vehicle.name)} wrapperClassName="absolute inset-0" className="transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
          </div>
          <span className="absolute top-5 left-5 rounded-full bg-white/90 px-4 py-1.5 text-[13px] font-extrabold text-navy backdrop-blur">{cap}</span>
        </div>
        <div className="p-6 md:p-8">
          <h3 className="text-[26px] font-extrabold text-navy md:text-[30px]">{L(vehicle.name)}</h3>
          {L(vehicle.tagline) && <p className="mt-1 text-[16px] text-muted">{L(vehicle.tagline)}</p>}
          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4">
              <dt className="flex items-center gap-2 text-[13px] font-semibold text-muted"><Users className="size-4" aria-hidden="true" /> {t('common.passengers')}</dt>
              <dd className="mt-1 text-[18px] font-extrabold text-navy">{cap}</dd>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <dt className="flex items-center gap-2 text-[13px] font-semibold text-muted"><Luggage className="size-4" aria-hidden="true" /> {t('common.luggage')}</dt>
              <dd className="mt-1 text-[18px] font-extrabold text-navy">{t('common.suitcases', { n: vehicle.luggageCapacity })}</dd>
            </div>
          </dl>
          {L(vehicle.description) && L(vehicle.description) !== L(vehicle.tagline) && <p className="mt-5 text-[15px] leading-relaxed text-muted">{L(vehicle.description)}</p>}
          {vehicle.features?.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2.5">
              {vehicle.features.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-[15px] text-navy">
                  <Check className="size-4 text-gold-600" aria-hidden="true" /> {L(f)}
                </li>
              ))}
            </ul>
          )}
          <Button variant="outline" to={`/reservar?vehicle=${vehicle.id}`} className="mt-8">
            {t('fleet.book')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </article>
    </Reveal>
  );
}

export function FleetSection({ withHeading = true }) {
  const { t } = useI18n();
  const { vehicles, loading, errors, reload } = useSiteData();
  const hasDemo = vehicles.some((v) => v.isDemo);
  return (
    <section id="flota" className="bg-white py-20 md:py-28">
      <div className="container-x">
        <div className="mb-12 flex flex-col justify-between gap-6 md:mb-16 lg:flex-row lg:items-end">
          {withHeading && <SectionHeading eyebrow={t('fleet.eyebrow')} title={t('fleet.title')} text={t('fleet.text')} />}
          {hasDemo && <p className="rounded-full border border-line px-4 py-2 text-[13px] font-semibold text-muted">{t('fleet.demo')}</p>}
        </div>
        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">{[1, 2].map((i) => <Skeleton key={i} className="h-[520px]" />)}</div>
        ) : errors.vehicles ? (
          <ErrorState message={t('common.error')} onRetry={reload} retryLabel={t('common.retry')} />
        ) : vehicles.length === 0 ? (
          <EmptyState message={t('fleet.empty')} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
            {vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
        )}
      </div>
    </section>
  );
}
