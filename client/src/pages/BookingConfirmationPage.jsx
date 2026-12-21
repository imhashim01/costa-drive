import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, Copy, Phone } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Seo } from '../components/Seo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { WhatsAppIcon } from '../components/ui/Icon.jsx';
import { ErrorState, Spinner } from '../components/ui/States.jsx';
import { FareDisplay } from '../components/FareDisplay.jsx';
import { publicApi } from '../services/publicApi.js';
import { toApiError } from '../services/api.js';
import { formatDate, formatMoney } from '../utils/format.js';
import { session } from '../utils/storage.js';
import { telHref, whatsappHref } from '../utils/contact.js';

function LookupForm({ onFound }) {
  const { t } = useI18n();
  const [v, setV] = useState({ reference: '', email: '' });
  const [state, setState] = useState({ loading: false, error: '' });
  const submit = async (e) => {
    e.preventDefault();
    setState({ loading: true, error: '' });
    try {
      const b = await publicApi.lookupBooking(v.reference.trim().toUpperCase(), { email: v.email.trim() });
      onFound(b);
    } catch (err) {
      setState({ loading: false, error: toApiError(err).message });
      return;
    }
    setState({ loading: false, error: '' });
  };
  return (
    <form onSubmit={submit} className="mt-8 grid gap-4 rounded-[24px] bg-white p-6 shadow-card ring-1 ring-line">
      <p className="font-extrabold text-navy">{t('confirm.lookup')}</p>
      <Field label={t('confirm.reference')}>{(a) => <Input {...a} placeholder="CD-270101-ABCDE" value={v.reference} onChange={(e) => setV({ ...v, reference: e.target.value })} required />}</Field>
      <Field label={t('booking.email')}>{(a) => <Input {...a} type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} required />}</Field>
      {state.error && <p role="alert" className="text-[14px] font-semibold text-red-600">{state.error}</p>}
      <Button type="submit" variant="navy" loading={state.loading}>{t('confirm.lookupButton')}</Button>
    </form>
  );
}

export function BookingConfirmationPage() {
  const { t, lang } = useI18n();
  const { settings } = useSiteData();
  const location = useLocation();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [waText] = useState(() => location.state?.waText || session.getJSON('cd_last_booking')?.waText || '');
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // After a refresh the navigation state is gone: reload the booking from the server (reference + email).
  useEffect(() => {
    if (booking) return;
    const last = session.getJSON('cd_last_booking');
    if (!last) {
      setLoading(false);
      return;
    }
    publicApi
      .lookupBooking(last.reference, last.token ? { token: last.token } : { email: last.email })
      .then(setBooking)
      .catch((e) => setError(toApiError(e).message))
      .finally(() => setLoading(false));
  }, [booking]);

  const tel = telHref(settings);

  return (
    <>
      <Seo title={t('confirm.title')} noindex />
      <section className="min-h-[70svh] bg-mist pt-32 pb-20 md:pt-40">
        <div className="container-x max-w-3xl">
          {loading ? (
            <Spinner label={t('common.loading')} />
          ) : error ? (
            <ErrorState message={error} />
          ) : !booking ? (
            <>
              <h1 className="text-[32px] font-extrabold text-navy">{t('confirm.notFound')}</h1>
              <LookupForm onFound={setBooking} />
            </>
          ) : (
            <div className="rounded-[28px] bg-white p-6 shadow-float ring-1 ring-line sm:p-10">
              <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="size-8" aria-hidden="true" />
              </span>
              <h1 className="mt-5 text-[32px] leading-tight font-extrabold text-navy md:text-[40px]">{t('confirm.title')}</h1>
              <p className="mt-3 text-[17px] leading-relaxed text-muted">{t('confirm.text', { name: booking.customerName })}</p>

              <div className="mt-7 grid gap-4 rounded-2xl bg-navy p-5 text-white sm:grid-cols-2">
                <div>
                  <p className="text-[13px] text-white/60">{t('confirm.reference')}</p>
                  <p className="mt-1 flex items-center gap-2 font-mono text-[22px] font-extrabold tracking-wider text-gold">
                    {booking.reference}
                    <button
                      type="button"
                      aria-label="Copiar"
                      onClick={() => navigator.clipboard?.writeText(booking.reference).then(() => setCopied(true))}
                      className="grid size-9 place-items-center rounded-full text-white/70 hover:bg-white/10"
                    >
                      <Copy className="size-4" aria-hidden="true" />
                    </button>
                    {copied && <span className="text-[12px] font-sans text-white/60">✓</span>}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-white/60">{t('confirm.status')}</p>
                  <p className="mt-1 inline-flex rounded-full bg-gold px-3 py-1 text-[14px] font-extrabold text-navy">{t(`status.${booking.status}`)}</p>
                </div>
              </div>

              <dl className="mt-6 grid gap-3 text-[15px] sm:grid-cols-2">
                <div><dt className="text-muted">{t('widget.origin')}</dt><dd className="font-bold text-navy">{booking.pickup}</dd></div>
                <div><dt className="text-muted">{t('widget.destination')}</dt><dd className="font-bold text-navy">{booking.destination}</dd></div>
                <div><dt className="text-muted">{t('widget.date')}</dt><dd className="font-bold text-navy">{formatDate(booking.date, lang)} · {booking.time}</dd></div>
                <div><dt className="text-muted">{t('common.passengers')}</dt><dd className="font-bold text-navy">{booking.passengers}</dd></div>
                {booking.returnTrip && <div><dt className="text-muted">{t('widget.return')}</dt><dd className="font-bold text-navy">{formatDate(booking.returnTrip.date, lang)} · {booking.returnTrip.time}</dd></div>}
                {booking.vehicleName && <div><dt className="text-muted">{t('booking.vehicle')}</dt><dd className="font-bold text-navy">{booking.vehicleName}</dd></div>}
                {booking.flightNumber && <div><dt className="text-muted">{t('booking.flight')}</dt><dd className="font-bold text-navy">{booking.flightNumber}</dd></div>}
              </dl>

              <div className="mt-6 rounded-2xl bg-mist p-5">
                {booking.confirmedFare != null ? (
                  <p className="text-[24px] font-extrabold text-navy">{formatMoney(booking.confirmedFare, booking.pricing.currency, lang)}</p>
                ) : (
                  <FareDisplay pricing={booking.pricing} tripType={booking.tripType} compact />
                )}
              </div>

              {waText && whatsappHref(settings) && (
                <div className="mt-6 rounded-2xl bg-[#25D366]/10 p-5 ring-1 ring-[#25D366]/30">
                  <Button href={whatsappHref(settings, waText)} target="_blank" rel="noreferrer" className="w-full !min-h-14 !bg-[#25D366] !text-white hover:!bg-[#1ebe5b]">
                    <WhatsAppIcon className="size-5" /> {t('confirm.whatsappOpen')}
                  </Button>
                  <p className="mt-3 text-center text-[13.5px] text-navy">{t('confirm.whatsappHint')}</p>
                </div>
              )}

              <p className="mt-6 text-[14.5px] text-muted">{booking.emailSent ? t('confirm.emailSent', { email: booking.email }) : t('confirm.emailNotSent')}</p>

              <div className="mt-7 flex flex-wrap gap-3">
                {!waText && whatsappHref(settings) && (
                  <Button href={whatsappHref(settings, `${t('confirm.reference')}: ${booking.reference} — ${booking.pickup} → ${booking.destination}, ${booking.date} ${booking.time}`)} target="_blank" rel="noreferrer" variant="navy">
                    <WhatsAppIcon /> {t('confirm.whatsapp')}
                  </Button>
                )}
                {tel && <Button href={tel} variant="outline"><Phone className="size-4" aria-hidden="true" /> {t('common.call')}</Button>}
                <Button to="/reservar" variant="subtle">{t('confirm.newBooking')}</Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
