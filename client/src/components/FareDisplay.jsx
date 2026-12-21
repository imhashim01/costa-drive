import { Gauge, Info, Loader2 } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { formatMoney } from '../utils/format.js';

/** Shows a server-calculated fare, always distinguishing route price / estimate / quote. */
export function FareDisplay({ pricing, loading, tripType, compact = false }) {
  const { t, lang } = useI18n();
  if (loading) {
    return (
      <p className="flex items-center gap-2 text-[14px] text-muted" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {t('fare.calculating')}
      </p>
    );
  }
  if (!pricing) return null;
  if (pricing.type === 'meter') {
    return (
      <div aria-live="polite">
        <p className="flex items-center gap-2 text-[16px] font-extrabold text-navy">
          <Gauge className="size-5 text-gold-600" aria-hidden="true" /> {t('fare.meter')}
        </p>
        {!compact && <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t('fare.meterNote')}</p>}
      </div>
    );
  }
  if (pricing.type === 'quote' || pricing.amount == null) {
    return (
      <div aria-live="polite">
        <p className="text-[13px] font-bold tracking-wide text-muted uppercase">{t('fare.quote')}</p>
        <p className={`mt-1 font-extrabold text-navy ${compact ? 'text-[16px]' : 'text-[18px]'}`}>{t('common.quoteMessage')}</p>
      </div>
    );
  }
  const isEstimate = pricing.type === 'estimate';
  return (
    <div aria-live="polite">
      <p className="text-[13px] font-bold tracking-wide text-muted uppercase">{isEstimate ? t('fare.estimate') : t('fare.fixed')}</p>
      <p className={`mt-1 font-extrabold text-navy ${compact ? 'text-[24px]' : 'text-[32px]'}`}>
        {isEstimate && <span className="mr-1 text-[0.7em] text-muted">≈</span>}
        {formatMoney(pricing.amount, pricing.currency, lang)}
      </p>
      {tripType === 'return' && <p className="text-[13px] text-muted">{t('fare.return')}</p>}
      {!compact && pricing.breakdown?.length > 1 && (
        <ul className="mt-3 grid gap-1 text-[13.5px] text-muted">
          {pricing.breakdown.map((b, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span>{b.label}</span>
              <span className="font-semibold text-navy">{formatMoney(b.amount, pricing.currency, lang)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-gold-100 px-3 py-2 text-[13px] text-navy">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {isEstimate ? t('fare.estimateNote') : t('fare.fixedNote')}
      </p>
    </div>
  );
}
