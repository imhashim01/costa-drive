import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock, MapPin, Navigation, Users } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { Reveal } from '../components/ui/Media.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';
import { todayMadrid } from '../utils/format.js';
import { whatsappHref } from '../utils/contact.js';
import { WhatsAppIcon } from '../components/ui/Icon.jsx';

export function TripTypeToggle({ value, onChange }) {
  const { t } = useI18n();
  const opts = [
    ['one_way', t('widget.oneWay')],
    ['return', t('widget.return')],
  ];
  return (
    <div role="radiogroup" aria-label={t('widget.tripType')} className="relative inline-flex rounded-full bg-mist p-1">
      {opts.map(([v, label]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`relative min-h-10 rounded-full px-4 text-[14px] font-bold transition-colors ${value === v ? 'bg-navy text-white' : 'text-navy/60 hover:text-navy'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function usePlaces() {
  const { settings } = useSiteData();
  return useMemo(() => {
    const places = settings?.places || [];
    const pickups = places.filter((p) => p.pickupAllowed);
    const restricted = Boolean(settings?.booking?.restrictPickupToPlaces && pickups.length);
    return { places, pickups, restricted, maxPassengers: settings?.booking?.maxPassengers || 8 };
  }, [settings]);
}

/** Home-page quick booking widget: validates the basics, then continues on /reservar with the values prefilled. */
export function QuickBooking() {
  const { t, L } = useI18n();
  const { settings } = useSiteData();
  const navigate = useNavigate();
  const { places, pickups, restricted, maxPassengers } = usePlaces();
  const [v, setV] = useState({ tripType: 'one_way', pickup: '', destination: '', date: '', time: '', passengers: '1' });
  const [errors, setErrors] = useState({});
  const today = todayMadrid();
  // Same rule as the booking page: bookings go through WhatsApp once the business number is set.
  const viaWhatsapp = Boolean(whatsappHref(settings));
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!v.pickup.trim()) err.pickup = t('validation.required');
    if (!v.destination.trim()) err.destination = t('validation.required');
    else if (v.destination.trim().toLowerCase() === v.pickup.trim().toLowerCase()) err.destination = t('validation.sameDest');
    if (!v.date) err.date = t('validation.date');
    else if (v.date < today) err.date = t('validation.pastDate');
    if (!v.time) err.time = t('validation.time');
    setErrors(err);
    if (Object.keys(err).length) return;
    navigate(`/reservar?${new URLSearchParams({ ...v, focus: 'name' }).toString()}`);
  };

  return (
    <div className="relative z-10 flow-root bg-mist">
      <Reveal className="container-x -mt-24 sm:-mt-28 lg:-mt-24" y={30}>
        <form noValidate onSubmit={submit} aria-label={t('widget.label')} className="relative rounded-[24px] bg-white p-4 shadow-float ring-1 ring-black/5 sm:p-6 lg:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="text-[16px] font-extrabold text-navy">{t('widget.title')}</p>
              <TripTypeToggle value={v.tripType} onChange={(tripType) => setV((s) => ({ ...s, tripType }))} />
            </div>
            {L(settings?.booking?.paymentNote) && (
              <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                {L(settings.booking.paymentNote)}
              </p>
            )}
          </div>
          <datalist id="places">
            {places.map((p) => (
              <option key={p.id || p.name} value={p.name} />
            ))}
          </datalist>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-[1.3fr_1.3fr_1.15fr_1fr_0.8fr_auto] xl:items-start">
            <div className="relative col-span-2 grid gap-3 sm:gap-4 md:col-span-4 md:grid-cols-2 xl:col-span-2">
              <Field label={t('widget.origin')} error={errors.pickup}>
                {(a) =>
                  restricted ? (
                    <Select {...a} icon={MapPin} value={v.pickup} onChange={set('pickup')} error={errors.pickup} className={v.pickup ? '' : '!text-navy/40'}>
                      <option value="" disabled>{t('widget.originPlaceholder')}</option>
                      {pickups.map((p) => (
                        <option key={p.id || p.name} value={p.name}>{p.name}</option>
                      ))}
                    </Select>
                  ) : (
                    <Input {...a} icon={MapPin} value={v.pickup} onChange={set('pickup')} placeholder={t('widget.originPlaceholder')} list="places" autoComplete="off" error={errors.pickup} />
                  )
                }
              </Field>
              <Field label={t('widget.destination')} error={errors.destination}>
                {(a) => <Input {...a} icon={Navigation} value={v.destination} onChange={set('destination')} placeholder={t('widget.destinationPlaceholder')} list="places" autoComplete="off" error={errors.destination} />}
              </Field>
            </div>
            <Field label={t('widget.date')} error={errors.date}>
              {(a) => <Input {...a} icon={CalendarDays} type="date" min={today} value={v.date} onChange={set('date')} error={errors.date} className={v.date ? '' : 'is-empty'} />}
            </Field>
            <Field label={t('widget.time')} error={errors.time}>
              {(a) => <Input {...a} icon={Clock} type="time" step={300} value={v.time} onChange={set('time')} error={errors.time} className={v.time ? '' : 'is-empty'} />}
            </Field>
            <Field label={t('common.passengers')} className="col-span-2 sm:col-span-1">
              {(a) => (
                <Select {...a} icon={Users} value={v.passengers} onChange={set('passengers')}>
                  {Array.from({ length: maxPassengers }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="col-span-2 sm:col-span-1 sm:pt-[25px]">
              {viaWhatsapp ? (
                <button type="submit" className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 text-[15px] font-bold whitespace-nowrap text-white transition hover:bg-[#1ebe5b] active:scale-[0.98]">
                  <WhatsAppIcon className="size-5" />
                  {t('booking.sendWhatsapp')}
                </button>
              ) : (
                <button type="submit" className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 text-[15px] font-bold whitespace-nowrap text-white transition hover:bg-navy-700 active:scale-[0.98]">
                  {t('widget.submit')}
                  <ArrowRight className="size-4 text-gold transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </form>
      </Reveal>
    </div>
  );
}
