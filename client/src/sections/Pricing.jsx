import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Gauge, MapPin, Navigation, Receipt } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { DemoBadge, Reveal, SectionHeading } from '../components/ui/Media.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { FareDisplay } from '../components/FareDisplay.jsx';
import { useFareQuote } from '../hooks/useFareQuote.js';
import { formatMoney } from '../utils/format.js';
import { ErrorState, Skeleton } from '../components/ui/States.jsx';

function RoutesCard() {
  const { t, lang } = useI18n();
  const { pricing, loading, errors, reload } = useSiteData();
  const navigate = useNavigate();
  const routes = (pricing?.routes || []).filter((r) => r.featured);
  const meter = (pricing?.fareMode || 'meter') === 'meter';
  const hasDemo = routes.some((r) => r.isDemo);

  return (
    <Reveal className="@container self-center rounded-[28px] bg-white p-3 shadow-card ring-1 ring-line sm:p-4">
      <div className="flex items-center justify-between px-4 pt-3 pb-4 sm:px-5">
        <p className="font-extrabold text-navy">{t('pricing.frequent')}</p>
        {hasDemo && !meter && <DemoBadge>{t('pricing.demoRoutes')}</DemoBadge>}
      </div>
      {loading ? (
        <div className="grid gap-2 p-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : errors.pricing ? (
        <ErrorState message={t('common.error')} onRetry={reload} retryLabel={t('common.retry')} />
      ) : routes.length === 0 ? (
        <p className="px-5 pb-6 text-[15px] text-muted">{t('pricing.noRoutes')}</p>
      ) : (
        <ul className="divide-y divide-line">
          {routes.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => navigate(`/reservar?${new URLSearchParams({ pickup: r.origin, destination: r.destination })}`)}
                className="group flex w-full flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl px-4 py-5 text-left transition hover:bg-mist sm:px-5 @lg:flex-nowrap"
              >
                <span className="min-w-0 basis-full @lg:flex-1 @lg:basis-auto">
                  <span className="block text-[13px] font-medium text-muted">{r.origin}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-[17px] font-extrabold text-navy">
                    <ArrowRight className="size-4 shrink-0 text-gold-600" aria-hidden="true" />
                    {r.destination}
                  </span>
                </span>
                <span className="ml-6 text-[14px] font-semibold text-muted @lg:ml-0">
                  {meter ? t('pricing.meter') : r.fixedFare != null ? <span className="text-[17px] font-extrabold text-navy">{formatMoney(r.fixedFare, pricing.currency, lang)}</span> : t('common.priceOnRequest')}
                </span>
                <span className="ml-auto rounded-full bg-navy px-4 py-2.5 text-[13px] font-bold whitespace-nowrap text-white transition group-hover:bg-gold group-hover:text-navy">
                  {meter || r.fixedFare != null ? t('common.bookNow') : t('common.requestQuote')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

export function FareEstimator() {
  const { t } = useI18n();
  const { settings } = useSiteData();
  const [v, setV] = useState({ pickup: '', destination: '' });
  const [submitted, setSubmitted] = useState(null);
  const { pricing, loading } = useFareQuote(submitted || {}, { enabled: Boolean(submitted), delay: 0 });
  const navigate = useNavigate();
  return (
    <div className="rounded-[28px] bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
      <h3 className="text-[22px] font-extrabold text-navy">{t('pricing.estimator')}</h3>
      <p className="mt-1 text-[15px] text-muted">{t('pricing.estimatorText')}</p>
      <datalist id="est-places">
        {(settings?.places || []).map((p) => <option key={p.id || p.name} value={p.name} />)}
      </datalist>
      <form
        className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (v.pickup.trim().length >= 2 && v.destination.trim().length >= 2) setSubmitted({ ...v });
        }}
      >
        <Field label={t('widget.origin')}>{(a) => <Input {...a} icon={MapPin} list="est-places" value={v.pickup} onChange={(e) => setV({ ...v, pickup: e.target.value })} autoComplete="off" />}</Field>
        <Field label={t('widget.destination')}>{(a) => <Input {...a} icon={Navigation} list="est-places" value={v.destination} onChange={(e) => setV({ ...v, destination: e.target.value })} autoComplete="off" />}</Field>
        <button type="submit" className="h-[52px] rounded-xl bg-navy px-6 font-bold text-white transition hover:bg-navy-700">{t('pricing.calculate')}</button>
      </form>
      {(loading || pricing) && (
        <div className="mt-6 rounded-2xl bg-mist p-5">
          <FareDisplay pricing={pricing} loading={loading} />
          {pricing && (
            <button type="button" onClick={() => navigate(`/reservar?${new URLSearchParams(submitted)}`)} className="mt-4 inline-flex items-center gap-2 text-[15px] font-bold text-navy underline underline-offset-4">
              {pricing.type === 'quote' ? t('common.requestQuote') : t('common.bookNow')} <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function PricingSection({ withHeading = true }) {
  const { t } = useI18n();
  const points = [
    [Gauge, t('pricing.official'), t('pricing.officialText')],
    [Receipt, t('pricing.closed'), t('pricing.closedText')],
    [FileText, t('pricing.invoice'), t('pricing.invoiceText')],
  ];
  return (
    <section id="tarifas" className="bg-mist py-20 md:py-28">
      <div className="container-x grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          {withHeading && <SectionHeading eyebrow={t('pricing.eyebrow')} title={t('pricing.title')} text={t('pricing.text')} />}
          <Reveal className="mt-10 grid gap-6">
            {points.map(([I, title, text]) => (
              <div key={title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-gold-600 ring-1 ring-line">
                  <I className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-extrabold text-navy">{title}</p>
                  <p className="text-[15px] text-muted">{text}</p>
                </div>
              </div>
            ))}
            <p className="text-[13px] text-muted">{t('pricing.conditions')}</p>
          </Reveal>
        </div>
        <RoutesCard />
      </div>
    </section>
  );
}
