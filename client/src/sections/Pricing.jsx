import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Gauge, MapPin, Moon, Navigation, Receipt, Search, Sun } from 'lucide-react';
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
                  {r.fixedFare != null ? (
                    <span className="block leading-tight">
                      {meter && <span className="block text-[11.5px] font-bold tracking-wide uppercase">{t('prices.approx')}</span>}
                      <span className="text-[17px] font-extrabold text-navy">{formatMoney(r.fixedFare, pricing.currency, lang)}</span>
                    </span>
                  ) : meter ? t('pricing.meter') : t('common.priceOnRequest')}
                </span>
                <span className="ml-auto rounded-full bg-navy px-4 py-2.5 text-[13px] font-bold whitespace-nowrap text-white transition group-hover:bg-gold group-hover:text-navy">
                  {meter || r.fixedFare != null ? t('common.bookNow') : t('common.requestQuote')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {(pricing?.routes || []).some((r) => r.fixedFare != null) && (
        <Link to="/tarifas#tabla-tarifas" className="mx-4 mt-1 mb-3 flex items-center justify-center gap-2 rounded-2xl border border-line py-3.5 text-[14.5px] font-bold text-navy transition hover:bg-mist sm:mx-5">
          {t('prices.seeAll')} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </Reveal>
  );
}

/**
 * Full list of approximate fares from Empuriabrava (Admin → Tarifas → Rutas). Two prices per
 * destination: weekdays 08:00–20:00 and nights / weekends / holidays. Searchable.
 */
export function FareTable() {
  const { t, lang } = useI18n();
  const { pricing } = useSiteData();
  const [q, setQ] = useState('');
  const routes = (pricing?.routes || []).filter((r) => r.fixedFare != null);
  if (!routes.length) return null;
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shown = q.trim() ? routes.filter((r) => norm(`${r.destination} ${r.origin}`).includes(norm(q.trim()))) : routes;
  const money = (n) => (n == null ? '—' : formatMoney(n, pricing.currency, lang));
  const origins = [...new Set(routes.map((r) => r.origin))];
  return (
    <section id="tabla-tarifas" className="scroll-mt-24 bg-white pb-16 md:pb-24">
      <div className="container-x max-w-4xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[28px] font-extrabold tracking-tight text-navy md:text-[34px]">{t('prices.title')}</h2>
            {origins.length === 1 && <p className="mt-1 text-muted">{t('prices.from', { place: origins[0] })}</p>}
          </div>
          <label className="relative block sm:w-72">
            <span className="sr-only">{t('prices.search')}</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-navy/40" aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('prices.search')} className="h-12 w-full rounded-full border border-line bg-white pr-4 pl-11 text-[16px] text-navy outline-none focus:border-navy focus:ring-4 focus:ring-gold/25" />
          </label>
        </div>
        <div className="overflow-hidden rounded-[24px] ring-1 ring-line">
          <table className="w-full text-left">
            <caption className="sr-only">{t('prices.title')}</caption>
            <thead className="bg-navy text-white">
              <tr>
                <th scope="col" className="px-4 py-4 text-[13px] font-bold tracking-wide uppercase sm:px-6">{t('prices.destination')}</th>
                <th scope="col" className="px-2 py-4 text-right text-[12px] font-bold sm:px-4 sm:text-[13px]">
                  <span className="inline-flex items-center gap-1.5 text-gold"><Sun className="size-4" aria-hidden="true" />{t('prices.day')}</span>
                  <span className="block font-semibold text-white/70">{t('prices.dayHours')}</span>
                </th>
                <th scope="col" className="px-4 py-4 text-right text-[12px] font-bold sm:px-6 sm:text-[13px]">
                  <span className="inline-flex items-center gap-1.5 text-gold"><Moon className="size-4" aria-hidden="true" />{t('prices.night')}</span>
                  <span className="block font-semibold text-white/70">{t('prices.nightHours')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.id} className="odd:bg-mist/50">
                  <th scope="row" className="px-4 py-3.5 text-[15.5px] font-semibold text-navy sm:px-6">
                    <Link to={`/reservar?${new URLSearchParams({ pickup: r.origin, destination: r.destination })}`} className="hover:underline">
                      {r.destination}
                    </Link>
                  </th>
                  <td className="px-2 py-3.5 text-right text-[15.5px] font-extrabold text-navy tabular-nums sm:px-4">{money(r.fixedFare)}</td>
                  <td className="px-4 py-3.5 text-right text-[15.5px] font-extrabold text-navy tabular-nums sm:px-6">{money(r.fareNight)}</td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-muted">{t('prices.noResults')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[13.5px] text-muted">{t('prices.note')}</p>
      </div>
    </section>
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
