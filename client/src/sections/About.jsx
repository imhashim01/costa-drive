import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BadgeCheck, MapPin, PenLine, Quote } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Reveal, SectionHeading, SmartImage } from '../components/ui/Media.jsx';
import { Button } from '../components/ui/Button.jsx';
import { RatingLink, Stars, displayRating } from '../components/ui/Stars.jsx';
import { initials } from '../utils/format.js';

export function AboutSection() {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  const benefits = settings?.benefits || [];
  const years = Number(settings?.company?.yearsExperience) || 0;
  return (
    <section id="nosotros" className="relative overflow-hidden bg-navy py-20 text-white md:py-28">
      <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-gold/10 blur-3xl" />
      <div className="container-x relative grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading eyebrow={t('about.eyebrow')} title={t('about.title')} text={L(settings?.about?.text)} light />
          <Reveal className="relative mt-10 aspect-[16/9] overflow-hidden rounded-[24px]">
            <SmartImage src={settings?.about?.image || '/images/about.jpg'} alt="" wrapperClassName="absolute inset-0" />
            {years > 0 && (
              <span className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-gold px-4 py-3 text-navy shadow-float">
                <span className="text-[34px] leading-none font-extrabold">{years}</span>
                <span className="text-[13px] leading-tight font-bold whitespace-pre-line">{t('about.years')}</span>
              </span>
            )}
          </Reveal>
          <Button to="/reservar" className="mt-10">
            {t('common.bookNow')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
        {benefits.length > 0 && (
          <ul className="border-t border-white/10">
            {benefits.map((b, i) => (
              <Reveal as="li" key={i} className="group flex gap-5 border-b border-white/10 py-7 md:gap-7 md:py-8">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/[0.06] text-gold ring-1 ring-white/10 transition duration-500 group-hover:bg-gold group-hover:text-navy">
                  <Icon name={b.icon} className="size-6" strokeWidth={1.8} />
                </span>
                <span>
                  <span className="block text-[21px] font-extrabold md:text-[24px]">{L(b.title)}</span>
                  {L(b.text) && <span className="mt-1.5 block max-w-md text-[16px] leading-relaxed text-white/65">{L(b.text)}</span>}
                </span>
              </Reveal>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

// Stylised Alt Empordà map from the prototype. Pin positions come from each place's coordinates,
// using a linear projection fitted to the prototype's hand-placed pins (not a geographic map).
const toXY = (p) => ({
  x: Math.min(94, Math.max(6, 167.4 * p.lng - 460.5)),
  y: Math.min(94, Math.max(6, 8463.4 - 199.6 * p.lat)),
});
const LABEL_POS = {
  right: 'top-1/2 left-full ml-3 -translate-y-1/2',
  top: 'bottom-full left-1/2 mb-3 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-3 -translate-x-1/2',
};

export function ZonesSection() {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  const all = settings?.places || [];
  // List pickup points (e.g. airports) as well as the places drawn on the map.
  const places = all.filter((p) => p.showOnMap || p.pickupAllowed);
  const [active, setActive] = useState(null);
  const base = places.find((p) => p.isBase) || places[0];
  const mapped = places.filter((p) => p.showOnMap && p.lat != null && p.lng != null).map((p) => ({ ...p, ...toXY(p) }));
  const baseXY = base && base.lat != null ? toXY(base) : null;
  if (!places.length) return null;
  return (
    <section id="zonas" className="bg-white py-20 md:py-28">
      <div className="container-x grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div>
          <SectionHeading eyebrow={t('zones.eyebrow')} title={t('zones.title')} text={t('zones.text')} />
          <Reveal>
            <ul className="mt-9 grid gap-2 sm:grid-cols-2">
              {places.map((p) => (
                <li key={p.id || p.name}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(p.name)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(p.name)}
                    onBlur={() => setActive(null)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${active === p.name ? 'border-navy bg-mist' : 'border-line hover:border-navy/30'} text-navy`}
                  >
                    <MapPin className="size-5 shrink-0 text-gold-600" aria-hidden="true" />
                    <span>
                      <span className="block font-extrabold">{p.name}</span>
                      <span className="text-[13px] text-muted">{p.pickupAllowed ? t('zones.pickup') : L(p.note)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {settings?.isDemo && <p className="mt-5 text-[13px] text-muted">{t('common.demoContent')}</p>}
          </Reveal>
        </div>
        <Reveal>
          <div className="relative aspect-[1/1] overflow-hidden rounded-[28px] bg-[#e9edf2] sm:aspect-[5/4] lg:aspect-[1/1]" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
              <defs>
                <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
                  <path d="M5 0H0V5" fill="none" stroke="#101d2b" strokeOpacity="0.05" strokeWidth="0.2" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid)" />
              <polygon points="70,0 66.7,6 75,12 95,16 88.3,22 71.7,29 63.3,32 60,42 64.2,56 75,70 78.3,90 75,100 100,100 100,0" fill="#101d2b" />
              <polyline points="70,0 66.7,6 75,12 95,16 88.3,22 71.7,29 63.3,32 60,42 64.2,56 75,70 78.3,90 75,100" fill="none" stroke="#f5b82e" strokeOpacity="0.6" strokeWidth="0.35" />
              {baseXY &&
                mapped
                  .filter((p) => p.name !== base.name)
                  .map((p) => <line key={p.name} x1={baseXY.x} y1={baseXY.y} x2={p.x} y2={p.y} stroke="#101d2b" strokeOpacity="0.18" strokeWidth="0.3" strokeDasharray="1 1" />)}
            </svg>
            <span className="absolute top-[44%] right-[5%] text-right text-[11px] leading-tight font-bold tracking-[0.2em] text-white/40 uppercase">{t('zones.sea')}</span>
            <span className="absolute top-[6%] left-[6%] text-[12px] font-bold tracking-[0.25em] text-navy/35 uppercase">{t('zones.region')}</span>
            {mapped.map((p, i) => {
              const isBase = base && p.name === base.name;
              const hi = active === p.name || isBase;
              // Base label to the right; others alternate above/below so nearby towns don't overlap.
              const pos = isBase || p.x < 25 ? 'right' : i % 2 ? 'bottom' : 'top';
              return (
                <div key={p.name} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                  <div className="relative -translate-x-1/2 -translate-y-1/2">
                    {isBase && <span className="absolute inset-0 animate-ping rounded-full bg-gold/60" />}
                    <span className={`relative block rounded-full border-2 border-white shadow-md transition-transform duration-300 ${isBase ? 'size-5 bg-gold' : 'size-3.5 bg-navy'} ${active === p.name ? 'scale-150' : ''}`} />
                    <span className={`absolute ${LABEL_POS[pos]} rounded-lg px-2.5 py-1 text-[12.5px] font-extrabold whitespace-nowrap shadow-sm transition ${hi ? 'bg-gold text-navy' : 'bg-white text-navy'} max-sm:hidden`}>
                      {p.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function TestimonialsSection() {
  const { t, lang } = useI18n();
  const { testimonials, reviews, settings } = useSiteData();
  const count = reviews?.count || 0;
  const g = displayRating(settings, null);
  const google = g?.source === 'google' ? g : null;
  const avg = reviews?.average;
  const fmt = (n) => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
  return (
    <section id="opiniones" className="scroll-mt-24 bg-mist py-20 md:py-28">
      <div className="container-x">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading eyebrow={t('reviews.eyebrow')} title={t('reviews.title')} />
          <div className="flex flex-wrap items-center gap-4">
            {google && (
              <RatingLink rating={google} className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3 ring-1 ring-line transition hover:ring-navy/30">
                <span className="text-[30px] font-extrabold text-navy">{fmt(google.average)}</span>
                <span>
                  <Stars value={google.average} label={t('reviews.ratingLabel', { avg: fmt(google.average) })} />
                  <span className="block text-[13px] text-muted">Google · {t('reviews.count', { n: new Intl.NumberFormat(lang).format(google.count) })}</span>
                </span>
              </RatingLink>
            )}
            {count > 0 && (
              <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3 ring-1 ring-line">
                <span className="text-[30px] font-extrabold text-navy">{fmt(avg)}</span>
                <span>
                  <Stars value={avg} label={t('reviews.ratingLabel', { avg: fmt(avg) })} />
                  <span className="block text-[13px] text-muted">{t(count === 1 ? 'reviews.countOne' : 'reviews.count', { n: count })}</span>
                </span>
              </div>
            )}
            <Button to="/valorar" variant="navy">
              <PenLine className="size-4" aria-hidden="true" /> {t('reviews.write')}
            </Button>
          </div>
        </div>
        {testimonials.length ? (
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.slice(0, 6).map((x) => (
              <Reveal key={x.id}>
                <figure className="flex h-full flex-col rounded-[24px] bg-white p-7 ring-1 ring-line transition duration-500 hover:-translate-y-1 hover:shadow-card md:p-8">
                  <div className="flex items-center justify-between gap-3">
                    {x.rating ? <Stars value={x.rating} label={t('reviews.ratingLabel', { avg: x.rating })} /> : <Quote className="size-7 text-gold" aria-hidden="true" />}
                    {x.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700">
                        <BadgeCheck className="size-3.5" aria-hidden="true" /> {t('reviews.verified')}
                      </span>
                    )}
                  </div>
                  <blockquote className="mt-5 flex-1 text-[17px] leading-relaxed text-navy">“{x.quote}”</blockquote>
                  <figcaption className="mt-7 flex items-center gap-3 border-t border-line pt-5">
                    <span className="grid size-11 place-items-center rounded-full bg-navy text-[14px] font-extrabold text-gold">{initials(x.authorName)}</span>
                    <span>
                      <span className="block font-extrabold text-navy">{x.authorName}</span>
                      {x.context && <span className="text-[13.5px] text-muted">{x.context}</span>}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-line md:p-12">
            <Stars value={null} size="size-7" className="justify-center" label="" />
            <p className="mt-4 text-[20px] font-extrabold text-navy">{t('reviews.emptyTitle')}</p>
            <p className="mx-auto mt-2 max-w-md text-muted">{t('reviews.emptyText')}</p>
          </div>
        )}
      </div>
    </section>
  );
}

/** Popular destinations: places marked "featured" with a photo in Admin → Ajustes → Lugares. */
export function DestinationsSection() {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  const items = (settings?.places || []).filter((p) => p.featured && p.image);
  if (!items.length) return null;
  return (
    <section id="destinos" className="bg-mist py-20 md:py-28">
      <div className="container-x">
        <div className="mb-12">
          <SectionHeading eyebrow={t('destinations.eyebrow')} title={t('destinations.title')} text={t('destinations.text')} />
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {items.map((p) => (
            <Reveal key={p.id || p.name} y={30}>
              <Link
                to={`/reservar?${new URLSearchParams({ destination: p.name })}`}
                className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-white ring-1 ring-line transition duration-500 hover:-translate-y-1 hover:shadow-card"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <SmartImage src={p.image} alt={p.name} wrapperClassName="absolute inset-0" className="transition-transform duration-[1.2s] ease-out group-hover:scale-105" />
                  {L(p.note) && <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-[12.5px] font-extrabold text-navy backdrop-blur">{L(p.note)}</span>}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-[20px] font-extrabold text-navy">{p.name}</h3>
                  {L(p.description) && <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted">{L(p.description)}</p>}
                  <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-bold text-navy">
                    {t('destinations.book')} <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
