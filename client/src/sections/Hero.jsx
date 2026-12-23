import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Clock, Phone } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { SmartImage } from '../components/ui/Media.jsx';
import { RatingLink, Stars, displayRating } from '../components/ui/Stars.jsx';
import { telHref } from '../utils/contact.js';

const fallbackHero = {
  eyebrow: { es: 'Servicio de taxi · Empuriabrava' },
  titleStart: { es: 'Servicio de taxi en' },
  titleHighlight: { es: 'la Costa Brava' },
  titleEnd: { es: '' },
  subtitle: { es: '' },
};

export function Hero() {
  const { t, L, lang } = useI18n();
  const { settings, reviews } = useSiteData();
  const reduce = useReducedMotion();
  const rating = displayRating(settings, reviews);
  const is24h = Boolean(settings?.contact?.available24h);
  const fmt = (n) => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
  const hero = settings?.hero?.titleStart?.es ? settings.hero : fallbackHero;
  const highlights = settings?.heroHighlights || [];
  const tel = telHref(settings);
  const lines = [L(hero.titleStart), L(hero.titleHighlight), L(hero.titleEnd)];

  const lineAnim = (i) =>
    reduce ? {} : { initial: { y: '105%' }, animate: { y: 0 }, transition: { duration: 0.9, delay: 0.15 + i * 0.1, ease: [0.22, 1, 0.36, 1] } };
  const fade = (d) => (reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d } });

  return (
    <section id="inicio" className="relative isolate overflow-hidden bg-navy">
      <div className="absolute inset-0 -z-10">
        <SmartImage
          src={settings?.hero?.image || '/images/hero.jpg'}
          alt=""
          eager
          wrapperClassName="size-full"
          className="animate-kenburns object-[58%_center] lg:object-[58%_88%] lg:!left-[14%] lg:!w-[118%] lg:max-w-none lg:[mask-image:linear-gradient(to_right,transparent,black_25%)]"
        />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/75 to-navy/10 lg:via-navy/55" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-navy via-navy/60 to-transparent" />
      <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-navy/70 to-transparent" />

      <div className="container-x flex min-h-[86svh] flex-col justify-center pt-32 pb-36 sm:pb-40 lg:min-h-0 lg:pt-[124px] lg:pb-36">
        <div className="max-w-3xl lg:max-w-none">
          {/* Rating + 24 h card (like the reference site). Real figures only: the business's Google rating
              entered in Admin → Ajustes, or else approved reviews from this website. Nothing is invented. */}
          {(rating || is24h) && (
            <motion.div {...fade(0)} className="mb-6 flex w-fit max-w-full items-stretch overflow-hidden rounded-2xl bg-white text-navy shadow-float">
              {rating && (
                <RatingLink rating={rating} className="flex items-center gap-1.5 px-3 py-2.5 transition hover:bg-mist sm:gap-2.5 sm:px-5 sm:py-3">
                  <Stars value={rating.average} size="size-3.5 sm:size-4" label={t('reviews.ratingLabel', { avg: fmt(rating.average) })} />
                  <span className="text-[14px] font-extrabold whitespace-nowrap sm:text-[15px]">
                    {fmt(rating.average)}{' '}
                    {/* Phones: "4,8 (126)" to fit; larger screens: "4,8 126 opiniones". */}
                    <span className="text-[12.5px] font-semibold text-muted sm:hidden" aria-hidden="true">({new Intl.NumberFormat(lang).format(rating.count)})</span>
                    <span className="text-[13px] font-semibold text-muted max-sm:sr-only">{t(rating.count === 1 ? 'reviews.countOne' : 'reviews.count', { n: new Intl.NumberFormat(lang).format(rating.count) })}</span>
                  </span>
                </RatingLink>
              )}
              {is24h && (
                <span className={`flex items-center gap-1.5 px-3 py-2.5 text-[13.5px] font-extrabold whitespace-nowrap sm:gap-2 sm:px-5 sm:py-3 sm:text-[14.5px] ${rating ? 'border-l border-line' : ''}`}>
                  <Clock className="size-4 text-gold-600 sm:size-[18px]" aria-hidden="true" /> {t('hero.service24')}
                </span>
              )}
            </motion.div>
          )}
          <motion.p {...fade(0)} className="mb-7 hidden items-center gap-2.5 rounded-full border border-white/15 lg:inline-flex bg-white/[0.08] py-1.5 pr-4 pl-2.5 text-[12px] font-bold tracking-[0.12em] text-white/90 uppercase backdrop-blur-md">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-gold" />
            </span>
            {L(hero.eyebrow)}
          </motion.p>
          <h1 className="max-w-4xl text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-white min-[400px]:text-[42px] sm:text-[56px] lg:max-w-none lg:text-[58px] xl:text-[62px]">
            {lines.map((line, i) =>
              line ? (
                <span key={i} className="block overflow-hidden pb-[0.06em]">
                  <motion.span className="block" {...lineAnim(i)}>
                    <span className={i === 1 ? 'text-gold' : ''}>{line}</span>
                  </motion.span>
                </span>
              ) : null,
            )}
          </h1>
          {L(hero.subtitle) && (
            <motion.p {...fade(0.45)} className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80 sm:text-[19px]">
              {L(hero.subtitle)}
            </motion.p>
          )}
          <motion.div {...fade(0.55)} className="mt-8 flex flex-wrap gap-3">
            <Button to="/reservar">
              {t('hero.cta')}
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Button>
            {tel && (
              <Button href={tel} variant="ghostLight">
                <Phone className="size-4" aria-hidden="true" /> {t('common.callUs')}
              </Button>
            )}
          </motion.div>
        </div>
        {highlights.length > 0 && (
          <ul className="mt-11 grid max-w-4xl grid-cols-2 gap-x-6 gap-y-4 border-t border-white/12 pt-6 sm:mt-12 lg:grid-cols-4" aria-label={t('hero.highlightsLabel')}>
            {highlights.map((h, i) => (
              <motion.li key={i} {...fade(0.65 + i * 0.06)} className="flex items-center gap-3 text-white">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.08] text-gold ring-1 ring-white/10">
                  <Icon name={h.icon} className="size-[18px]" strokeWidth={1.8} />
                </span>
                <span className="text-[14px] leading-snug font-bold sm:text-[15px]">{L(h.title)}</span>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
