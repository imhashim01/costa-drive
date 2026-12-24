import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Baby, CalendarDays, Check, Clock, ChevronDown, Gauge, Handshake, Luggage, Mail, MapPin, Navigation, Phone, Plane, ShieldCheck, User, Users } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Seo } from '../components/Seo.jsx';
import { PageHero } from '../layouts/PublicLayout.jsx';
import { Checkbox, Field, Input, Select, Textarea } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';
import { WhatsAppIcon } from '../components/ui/Icon.jsx';
import { FareDisplay } from '../components/FareDisplay.jsx';
import { TripTypeToggle, usePlaces } from '../sections/QuickBooking.jsx';
import { useFareQuote } from '../hooks/useFareQuote.js';
import { publicApi } from '../services/publicApi.js';
import { toApiError } from '../services/api.js';
import { COUNTRY_CODES } from '../config/site.js';
import { formatDate, formatMoney, normalizePlace, todayMadrid } from '../utils/format.js';

const money = (n, lang) => formatMoney(n, 'EUR', lang);
import { session } from '../utils/storage.js';
import { whatsappHref } from '../utils/contact.js';
import { buildWhatsappBookingText, isMobileDevice } from '../utils/whatsappBooking.js';

const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });

function useBookingSchema({ maxPassengers, pickups, restricted, phoneRequired }) {
  const { t } = useI18n();
  return useMemo(() => {
    const today = todayMadrid();
    const req = (min = 1) => z.string().trim().min(min, t(min > 1 ? 'validation.min2' : 'validation.required'));
    const phone = z
      .string()
      .trim()
      .refine((v) => (!v && !phoneRequired) || (/^[0-9 ()-]{6,20}$/.test(v) && v.replace(/\D/g, '').length >= 6), t('validation.phone'));
    return z
      .object({
        tripType: z.enum(['one_way', 'return']),
        fareAgreement: z.enum(['meter', 'fixed']),
        pickup: req(2),
        destination: req(2),
        date: z.string().min(1, t('validation.date')).refine((d) => d >= today, t('validation.pastDate')),
        time: z.string().regex(/^\d{2}:\d{2}$/, t('validation.time')),
        returnDate: z.string().optional(),
        returnTime: z.string().optional(),
        passengers: z.coerce.number().int().min(1).max(maxPassengers),
        vehicleId: z.string().optional(),
        serviceSlug: z.string().optional(),
        flightNumber: z
          .string()
          .trim()
          .optional()
          .refine((v) => !v || /^[A-Za-z0-9]{2,3}\s?\d{1,5}[A-Za-z]?$/.test(v), t('validation.flight')),
        childSeats: z.coerce.number().int().min(0).max(4),
        luggage: z.string().max(200).optional(),
        specialRequests: z.string().max(1000).optional(),
        name: req(2),
        email: z
          .string()
          .trim()
          .refine((v) => !v || z.string().email().safeParse(v).success, t('validation.email')),
        phoneCountryCode: z.string().regex(/^\+\d{1,4}$/),
        phone,
        privacyAccepted: z.literal(true, { errorMap: () => ({ message: t('validation.privacy') }) }),
        website: z.string().max(0).optional(), // honeypot
      })
      .superRefine((d, ctx) => {
        if (normalizePlace(d.pickup) === normalizePlace(d.destination)) ctx.addIssue({ code: 'custom', path: ['destination'], message: t('validation.sameDest') });
        if (restricted && d.pickup && !pickups.some((p) => normalizePlace(p.name) === normalizePlace(d.pickup))) {
          ctx.addIssue({ code: 'custom', path: ['pickup'], message: t('booking.pickupRestricted', { places: pickups.map((p) => p.name).join(', ') }) });
        }
        if (d.tripType === 'return') {
          if (!d.returnDate) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: t('validation.date') });
          if (!d.returnTime) ctx.addIssue({ code: 'custom', path: ['returnTime'], message: t('validation.time') });
          if (d.returnDate && d.returnTime && `${d.returnDate}T${d.returnTime}` <= `${d.date}T${d.time}`) {
            ctx.addIssue({ code: 'custom', path: ['returnTime'], message: t('validation.returnAfter') });
          }
        }
      });
  }, [t, maxPassengers, pickups, restricted, phoneRequired]);
}

function Section({ step, title, children }) {
  return (
    <fieldset className="rounded-[24px] bg-white p-5 shadow-card ring-1 ring-line sm:p-7">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="mb-5 flex items-center gap-3 text-[18px] font-extrabold text-navy">
        <span className="grid size-8 place-items-center rounded-full bg-navy text-[14px] text-gold">{step}</span>
        {title}
      </p>
      {children}
    </fieldset>
  );
}

export function BookingPage() {
  const { t, L, lang, tRich } = useI18n();
  const { settings, services, vehicles, pricing: sitePricing } = useSiteData();
  // Taximeter mode: the fare is the meter's, so there is nothing to ask the server (no API calls while typing).
  const meterMode = (sitePricing?.fareMode ?? 'meter') === 'meter';
  const { places, pickups, restricted, maxPassengers } = usePlaces();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const idempotencyKey = useRef(uuid());
  const [submitError, setSubmitError] = useState('');
  const [showMore, setShowMore] = useState(false);
  const today = todayMadrid();
  // Booking is sent through WhatsApp when the business number is configured (client's choice).
  const viaWhatsapp = Boolean(whatsappHref(settings));
  const schema = useBookingSchema({ maxPassengers, pickups, restricted, phoneRequired: !viaWhatsapp });

  const p = (k) => params.get(k) || '';
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      tripType: p('tripType') === 'return' ? 'return' : 'one_way',
      fareAgreement: p('pay') === 'fixed' ? 'fixed' : 'meter',
      pickup: p('pickup'),
      destination: p('destination'),
      date: p('date'),
      time: p('time'),
      returnDate: '',
      returnTime: '',
      passengers: Math.min(Number(p('passengers')) || 1, maxPassengers),
      vehicleId: p('vehicle'),
      serviceSlug: p('service'),
      flightNumber: '',
      childSeats: 0,
      luggage: '',
      specialRequests: '',
      name: '',
      email: '',
      phoneCountryCode: '+34',
      phone: '',
      privacyAccepted: false,
      website: '',
    },
  });

  // Coming from the home widget: trip details are filled in, so jump straight to the name field.
  useEffect(() => {
    if (params.get('focus') !== 'name') return;
    const id = setTimeout(() => {
      setFocus('name');
      document.activeElement?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    }, 350);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const w = useWatch({ control });
  // Restricted pickup: if a prefilled pickup isn't allowed, leave it empty instead of failing later.
  useEffect(() => {
    if (restricted && w.pickup && !pickups.some((x) => normalizePlace(x.name) === normalizePlace(w.pickup))) setValue('pickup', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restricted, pickups]);
  // Open the optional section when a link prefilled something in it.
  useEffect(() => {
    if (p('vehicle') || p('service')) setShowMore(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quoteInput = { pickup: w.pickup, destination: w.destination, passengers: Number(w.passengers) || 1, vehicleId: w.vehicleId || '', tripType: w.tripType, childSeats: Number(w.childSeats) || 0, time: w.time || undefined, date: w.date || undefined };
  const { pricing, loading: quoting } = useFareQuote(quoteInput, { enabled: !meterMode });
  // Reference prices from the fare table for this journey (either direction when the route allows it).
  const routeFare = useMemo(() => {
    const a = normalizePlace(w.pickup || '');
    const b = normalizePlace(w.destination || '');
    if (!a || !b) return null;
    return (sitePricing?.routes || []).find((r) => r.fixedFare != null && ((normalizePlace(r.origin) === a && normalizePlace(r.destination) === b) || (r.bidirectional !== false && normalizePlace(r.origin) === b && normalizePlace(r.destination) === a))) || null;
  }, [sitePricing, w.pickup, w.destination]);
  const selectedVehicle = vehicles.find((v) => v.id === w.vehicleId);
  const selectedService = services.find((s) => s.slug === w.serviceSlug);

  const onSubmit = async (data) => {
    setSubmitError('');
    // Pop-up blockers only allow windows opened directly by the click, so on desktop we open
    // the WhatsApp tab now and point it at the message once the booking is saved.
    const mobile = isMobileDevice();
    const waWindow = viaWhatsapp && !mobile ? window.open('', '_blank') : null;
    try {
      const { booking, accessToken } = await publicApi.createBooking({
        ...data,
        channel: viaWhatsapp ? 'whatsapp' : 'web',
        locale: lang,
        idempotencyKey: idempotencyKey.current,
      });
      const waText = viaWhatsapp
        ? buildWhatsappBookingText(data, { reference: booking.reference, vehicleName: selectedVehicle ? L(selectedVehicle.name) : '', serviceName: selectedService ? L(selectedService.name) : '', lang })
        : '';
      const waUrl = viaWhatsapp ? whatsappHref(settings, waText) : null;
      session.setJSON('cd_last_booking', { reference: booking.reference, token: accessToken, waText });
      navigate('/reserva/confirmacion', { state: { booking, waText }, replace: true });
      if (waUrl) {
        if (waWindow) waWindow.location.href = waUrl;
        else window.location.href = waUrl; // mobile: hands over to the WhatsApp app
      }
    } catch (err) {
      waWindow?.close();
      const e = toApiError(err);
      const fields = Object.entries(e.fieldErrors);
      fields.forEach(([field, message]) => setError(field, { type: 'server', message }));
      if (fields.length) {
        if (['flightNumber', 'childSeats', 'luggage', 'specialRequests', 'vehicleId', 'serviceSlug'].includes(fields[0][0])) setShowMore(true);
        setTimeout(() => setFocus(fields[0][0]), 0);
      }
      setSubmitError(fields.length ? t('booking.fixErrors') : e.message || t('booking.genericError'));
    }
  };

  const onInvalid = (errs) => {
    if (['flightNumber', 'childSeats', 'luggage', 'specialRequests'].some((k) => errs[k])) setShowMore(true);
    setSubmitError(t('booking.fixErrors'));
  };

  return (
    <>
      <Seo title={t('seo.booking')} description={t('booking.subtitle')} />
      <PageHero eyebrow={t('cta.eyebrow')} title={t('booking.title')} text={t('booking.subtitle')} />
      <section className="bg-mist py-12 md:py-16">
        <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="container-x grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-8">
          <div className="grid gap-6">
            <Section step={1} title={t('booking.journey')}>
              <div className="mb-5">
                <TripTypeToggle value={w.tripType} onChange={(v) => setValue('tripType', v, { shouldValidate: false })} />
              </div>
              <datalist id="booking-places">
                {places.map((pl) => <option key={pl.id || pl.name} value={pl.name} />)}
              </datalist>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('widget.origin')} required error={errors.pickup?.message}>
                  {(a) =>
                    restricted ? (
                      <Select {...a} icon={MapPin} error={errors.pickup} {...register('pickup')}>
                        <option value="">{t('widget.originPlaceholder')}</option>
                        {pickups.map((x) => <option key={x.id || x.name} value={x.name}>{x.name}</option>)}
                      </Select>
                    ) : (
                      <Input {...a} icon={MapPin} list="booking-places" autoComplete="off" placeholder={t('widget.originPlaceholder')} error={errors.pickup} {...register('pickup')} />
                    )
                  }
                </Field>
                <Field label={t('widget.destination')} required error={errors.destination?.message}>
                  {(a) => <Input {...a} icon={Navigation} list="booking-places" autoComplete="off" placeholder={t('widget.destinationPlaceholder')} error={errors.destination} {...register('destination')} />}
                </Field>
                <Field label={t('widget.date')} required error={errors.date?.message}>
                  {(a) => <Input {...a} icon={CalendarDays} type="date" min={today} error={errors.date} {...register('date')} />}
                </Field>
                <Field label={t('widget.time')} required error={errors.time?.message}>
                  {(a) => <Input {...a} icon={Clock} type="time" step={300} error={errors.time} {...register('time')} />}
                </Field>
                {w.tripType === 'return' && (
                  <>
                    <Field label={t('booking.returnDate')} required error={errors.returnDate?.message}>
                      {(a) => <Input {...a} icon={CalendarDays} type="date" min={w.date || today} error={errors.returnDate} {...register('returnDate')} />}
                    </Field>
                    <Field label={t('booking.returnTime')} required error={errors.returnTime?.message}>
                      {(a) => <Input {...a} icon={Clock} type="time" step={300} error={errors.returnTime} {...register('returnTime')} />}
                    </Field>
                  </>
                )}
                <Field label={t('common.passengers')} required error={errors.passengers?.message}>
                  {(a) => (
                    <Select {...a} icon={Users} {...register('passengers')}>
                      {Array.from({ length: maxPassengers }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                    </Select>
                  )}
                </Field>
              </div>
              <PaymentChoice value={w.fareAgreement} onChange={(v) => setValue('fareAgreement', v, { shouldValidate: false })} route={routeFare} />
            </Section>

            <Section step={2} title={t('booking.you')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('booking.name')} required error={errors.name?.message} className="sm:col-span-2">
                  {(a) => <Input {...a} icon={User} autoComplete="name" error={errors.name} {...register('name')} />}
                </Field>
                <div className="grid grid-cols-[130px_1fr] gap-3 sm:col-span-2">
                  <Field label={t('booking.countryCode')} error={errors.phoneCountryCode?.message}>
                    {(a) => (
                      <Select {...a} autoComplete="tel-country-code" {...register('phoneCountryCode')}>
                        {COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                      </Select>
                    )}
                  </Field>
                  <Field label={viaWhatsapp ? `${t('booking.phone')} (${t('booking.optional')})` : t('booking.phone')} required={!viaWhatsapp} error={errors.phone?.message} hint={viaWhatsapp ? t('booking.phoneHint') : undefined}>
                    {(a) => <Input {...a} type="tel" icon={Phone} autoComplete="tel-national" inputMode="tel" error={errors.phone} {...register('phone')} />}
                  </Field>
                </div>
                <Field label={`${t('booking.email')} (${t('booking.optional')})`} error={errors.email?.message} hint={t('booking.emailHint')} className="sm:col-span-2">
                  {(a) => <Input {...a} type="email" icon={Mail} autoComplete="email" inputMode="email" error={errors.email} {...register('email')} />}
                </Field>
              </div>
              {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
              <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
                <label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label>
              </div>

              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                aria-expanded={showMore}
                aria-controls="booking-more"
                className="mt-6 flex w-full items-center justify-between rounded-2xl border border-line px-4 py-3.5 text-left text-[15px] font-bold text-navy hover:border-navy/30"
              >
                {t('booking.moreDetails')}
                <ChevronDown className={`size-5 transition ${showMore ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              <div id="booking-more" hidden={!showMore} className="mt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t('booking.flight')} error={errors.flightNumber?.message} hint={t('booking.flightHint')}>
                    {(a) => <Input {...a} icon={Plane} placeholder="VY1234" autoCapitalize="characters" error={errors.flightNumber} {...register('flightNumber')} />}
                  </Field>
                  <Field label={t('booking.childSeats')} error={errors.childSeats?.message}>
                    {(a) => (
                      <Select {...a} icon={Baby} {...register('childSeats')}>
                        {Array.from({ length: (settings?.booking?.maxChildSeats ?? 3) + 1 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                      </Select>
                    )}
                  </Field>
                  <Field label={t('booking.luggage')} className="sm:col-span-2" error={errors.luggage?.message}>
                    {(a) => <Input {...a} icon={Luggage} maxLength={200} placeholder={t('booking.luggagePlaceholder')} {...register('luggage')} />}
                  </Field>
                  {services.length > 0 && (
                    <Field label={t('booking.service')}>
                      {(a) => (
                        <Select {...a} {...register('serviceSlug')}>
                          <option value="">{t('booking.noService')}</option>
                          {services.map((s) => <option key={s.id} value={s.slug}>{L(s.name)}</option>)}
                        </Select>
                      )}
                    </Field>
                  )}
                  {vehicles.length > 0 && (
                    <Field label={t('booking.vehicle')} error={errors.vehicleId?.message}>
                      {(a) => (
                        <Select {...a} {...register('vehicleId')}>
                          <option value="">{t('booking.anyVehicle')}</option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id} disabled={Number(w.passengers) > v.passengerCapacity}>
                              {L(v.name)} · {t('booking.capacity', { n: v.passengerCapacity })}
                            </option>
                          ))}
                        </Select>
                      )}
                    </Field>
                  )}
                  <Field label={t('booking.requests')} className="sm:col-span-2" error={errors.specialRequests?.message}>
                    {(a) => <Textarea {...a} rows={3} maxLength={1000} placeholder={t('booking.requestsPlaceholder')} {...register('specialRequests')} />}
                  </Field>
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-mist p-4">
                <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden="true" />
                  {t('booking.privacyNotice')}
                </p>
                <div className="mt-4">
                  <Checkbox
                    id="privacyAccepted"
                    error={errors.privacyAccepted}
                    aria-invalid={Boolean(errors.privacyAccepted)}
                    label={tRich('booking.privacy', { link: <Link to="/privacidad" target="_blank" className="font-bold underline underline-offset-2">{t('booking.privacyLink')}</Link> })}
                    {...register('privacyAccepted')}
                  />
                  {errors.privacyAccepted && <p role="alert" className="mt-1.5 text-[13px] font-semibold text-red-600">{errors.privacyAccepted.message}</p>}
                </div>
              </div>
            </Section>
          </div>

          <aside className="lg:sticky lg:top-28">
            <div className="rounded-[24px] bg-white p-6 shadow-card ring-1 ring-line">
              <p className="text-[18px] font-extrabold text-navy">{t('booking.summary')}</p>
              <dl className="mt-4 grid gap-2 text-[14.5px]">
                {w.pickup && <div className="flex justify-between gap-3"><dt className="text-muted">{t('widget.origin')}</dt><dd className="text-right font-semibold text-navy">{w.pickup}</dd></div>}
                {w.destination && <div className="flex justify-between gap-3"><dt className="text-muted">{t('widget.destination')}</dt><dd className="text-right font-semibold text-navy">{w.destination}</dd></div>}
                {w.date && <div className="flex justify-between gap-3"><dt className="text-muted">{t('widget.date')}</dt><dd className="text-right font-semibold text-navy">{formatDate(w.date, lang)} {w.time}</dd></div>}
                <div className="flex justify-between gap-3"><dt className="text-muted">{t('common.passengers')}</dt><dd className="font-semibold text-navy">{w.passengers}</dd></div>
                {selectedVehicle && <div className="flex justify-between gap-3"><dt className="text-muted">{t('booking.vehicle')}</dt><dd className="text-right font-semibold text-navy">{L(selectedVehicle.name)}</dd></div>}
              </dl>
              <div className="mt-5 border-t border-line pt-5">
                {w.fareAgreement === 'fixed' ? (
                  <FixedPriceSummary route={routeFare} />
                ) : !meterMode && w.pickup && w.destination ? (
                  <FareDisplay pricing={pricing} loading={quoting} tripType={w.tripType} />
                ) : (
                  <FareDisplay pricing={{ type: 'meter' }} />
                )}
              </div>
              {submitError && (
                <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[14px] font-semibold text-red-700">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {submitError}
                </p>
              )}
              {viaWhatsapp ? (
                <>
                  <Button type="submit" loading={isSubmitting} className="mt-5 w-full !min-h-14 !bg-[#25D366] !text-white hover:!bg-[#1ebe5b]">
                    {!isSubmitting && <WhatsAppIcon className="size-5" />}
                    {isSubmitting ? t('booking.submitting') : t('booking.sendWhatsapp')}
                  </Button>
                  <p className="mt-3 text-center text-[12.5px] leading-relaxed text-muted">{t('booking.whatsappHint')}</p>
                </>
              ) : (
                <>
                  <Button type="submit" loading={isSubmitting} className="mt-5 w-full !min-h-14">
                    {isSubmitting ? t('booking.submitting') : t('booking.sendRequest')}
                    {!isSubmitting && <ArrowRight className="size-4" aria-hidden="true" />}
                  </Button>
                  <p className="mt-3 text-center text-[12.5px] text-muted">{t('booking.pendingNote')}</p>
                </>
              )}
            </div>
          </aside>
        </form>
      </section>
    </>
  );
}


/** "How do you want to pay?" — by taximeter, or a closed price agreed before the trip. */
function PaymentChoice({ value, onChange, route }) {
  const { t, lang } = useI18n();
  const options = [
    { id: 'meter', icon: Gauge, title: t('booking.payMeter'), text: t('booking.payMeterText') },
    { id: 'fixed', icon: Handshake, title: t('booking.payFixed'), text: t('booking.payFixedText') },
  ];
  return (
    <fieldset className="mt-6 border-t border-line pt-6">
      <legend className="sr-only">{t('booking.payTitle')}</legend>
      <p aria-hidden="true" className="text-[16px] font-extrabold text-navy">{t('booking.payTitle')}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-muted">{t('booking.payIntro')}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {options.map(({ id, icon: Ico, title, text }) => {
          const on = value === id;
          return (
            <label key={id} data-pay={id} className={`relative flex cursor-pointer gap-3 rounded-2xl p-4 ring-1 transition ${on ? 'bg-gold-100 ring-2 ring-gold' : 'bg-white ring-line hover:ring-gold'}`}>
              <input type="radio" name="fareAgreement" value={id} checked={on} onChange={() => onChange(id)} className="peer sr-only" />
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? 'bg-gold text-navy' : 'bg-mist text-gold-600'}`}><Ico className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0 pr-5">
                <span className="block text-[15px] font-extrabold text-navy">{title}</span>
                <span className="mt-1 block text-[13.5px] leading-relaxed text-muted">{text}</span>
              </span>
              {on && <Check className="absolute top-3 right-3 size-4 text-gold-600" aria-hidden="true" />}
              <span className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-navy" aria-hidden="true" />
            </label>
          );
        })}
      </div>
      {value === 'fixed' && (
        <p className="mt-3 rounded-xl bg-mist p-3.5 text-[13.5px] leading-relaxed text-navy" aria-live="polite">
          {route ? t('booking.payFixedRoute', { day: money(route.fixedFare, lang), night: money(route.fareNight ?? route.fixedFare, lang) }) : t('booking.payFixedNoRoute')}
        </p>
      )}
    </fieldset>
  );
}

function FixedPriceSummary({ route }) {
  const { t, lang } = useI18n();
  return (
    <div aria-live="polite">
      <p className="flex items-center gap-2 text-[16px] font-extrabold text-navy">
        <Handshake className="size-5 text-gold-600" aria-hidden="true" /> {t('booking.payFixed')}
      </p>
      {route && (
        <p className="mt-2 text-[14px] text-navy">
          {t('prices.approx')} <strong>{money(route.fixedFare, lang)}</strong> · <span className="text-muted">{t('prices.night')}: {money(route.fareNight ?? route.fixedFare, lang)}</span>
        </p>
      )}
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t('booking.payFixedSummary')}</p>
    </div>
  );
}
