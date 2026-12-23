import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Hash, Route, User } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { Seo } from '../components/Seo.jsx';
import { PageHero } from '../layouts/PublicLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Checkbox, Field, Input, Textarea } from '../components/ui/Field.jsx';
import { StarInput } from '../components/ui/Stars.jsx';
import { publicApi } from '../services/publicApi.js';
import { toApiError } from '../services/api.js';

const REF = /^((CD|TS)-\d{6}-[A-Z0-9]{5})?$/;

/**
 * "Leave a review" page (/valorar). The business can send this link to customers after a trip,
 * e.g. /valorar?ref=TS-261223-AB12C. Reviews are saved hidden and appear once approved in the admin.
 */
export function ReviewPage() {
  const { t, tRich, lang } = useI18n();
  const [params] = useSearchParams();
  const [v, setV] = useState({ rating: 0, authorName: '', context: '', quote: '', bookingReference: (params.get('ref') || '').toUpperCase(), consent: false, website: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | done
  const [formError, setFormError] = useState('');
  const set = (k) => (e) => {
    setV((s) => ({ ...s, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));
    setErrors((er) => (er[k] ? { ...er, [k]: undefined } : er)); // clear the message once the field is fixed
  };

  const validate = () => {
    const e = {};
    if (!v.rating) e.rating = t('review.errRating');
    if (v.authorName.trim().length < 2) e.authorName = t('review.errName');
    if (v.quote.trim().length < 10) e.quote = t('review.errText');
    if (!REF.test(v.bookingReference.trim().toUpperCase())) e.bookingReference = t('review.errRef');
    if (!v.consent) e.consent = t('validation.privacy');
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) {
      document.querySelector(`[data-field="${Object.keys(e)[0]}"]`)?.focus();
      return;
    }
    setState('sending');
    try {
      await publicApi.submitReview({ ...v, bookingReference: v.bookingReference.trim().toUpperCase(), locale: lang });
      setState('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const a = toApiError(err);
      setErrors(a.fieldErrors);
      setFormError(a.status === 429 ? t('review.errTooMany') : a.message);
      setState('idle');
    }
  };

  const starLabels = [1, 2, 3, 4, 5].map((n) => t(`review.star${n}`));

  return (
    <>
      <Seo title={t('review.title')} description={t('review.text')} />
      <PageHero eyebrow={t('reviews.eyebrow')} title={t('review.title')} text={t('review.text')} />
      <section className="bg-mist py-14 md:py-20">
        <div className="container-x max-w-2xl">
          {state === 'done' ? (
            <div className="rounded-[28px] bg-white p-8 text-center ring-1 ring-line md:p-12" role="status">
              <CheckCircle2 className="mx-auto size-14 text-emerald-600" aria-hidden="true" />
              <h2 className="mt-5 text-[28px] font-extrabold tracking-tight text-navy">{t('review.thanksTitle')}</h2>
              <p className="mt-3 text-[16.5px] text-muted">{t('review.thanksText')}</p>
              <Button to="/" className="mt-8">{t('review.backHome')}</Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="relative grid gap-6 rounded-[28px] bg-white p-6 ring-1 ring-line sm:p-8 md:p-10">
              <div data-field="rating" tabIndex={-1} className="outline-none">
                <StarInput value={v.rating} onChange={set('rating')} label={t('review.rating')} labels={starLabels} error={errors.rating} />
              </div>
              <Field label={t('review.name')} required error={errors.authorName} hint={t('review.nameHint')}>
                {(a) => <Input {...a} data-field="authorName" icon={User} autoComplete="given-name" maxLength={60} value={v.authorName} onChange={set('authorName')} error={errors.authorName} />}
              </Field>
              <Field label={`${t('review.trip')} (${t('booking.optional')})`} error={errors.context}>
                {(a) => <Input {...a} icon={Route} maxLength={80} placeholder={t('review.tripPlaceholder')} value={v.context} onChange={set('context')} />}
              </Field>
              <Field label={t('review.comment')} required error={errors.quote}>
                {(a) => <Textarea {...a} data-field="quote" rows={5} maxLength={600} placeholder={t('review.commentPlaceholder')} value={v.quote} onChange={set('quote')} error={errors.quote} />}
              </Field>
              <Field label={`${t('review.reference')} (${t('booking.optional')})`} error={errors.bookingReference} hint={t('review.referenceHint')}>
                {(a) => <Input {...a} data-field="bookingReference" icon={Hash} maxLength={16} placeholder="TS-261223-AB12C" autoCapitalize="characters" value={v.bookingReference} onChange={set('bookingReference')} error={errors.bookingReference} />}
              </Field>
              {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
              <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
                <label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} /></label>
              </div>
              <div>
                <Checkbox
                  id="review-consent"
                  data-field="consent"
                  checked={v.consent}
                  onChange={set('consent')}
                  error={errors.consent}
                  aria-invalid={Boolean(errors.consent)}
                  label={tRich('review.consent', { link: <Link to="/privacidad" target="_blank" className="font-bold underline underline-offset-2">{t('booking.privacyLink')}</Link> })}
                />
                {errors.consent && <p role="alert" className="mt-1.5 text-[13px] font-semibold text-red-600">{errors.consent}</p>}
              </div>
              {formError && (
                <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-[14px] font-semibold text-red-700">
                  {formError}
                </p>
              )}
              <Button type="submit" disabled={state === 'sending'} className="w-full !min-h-14">
                {state === 'sending' ? t('review.sending') : t('review.submit')}
              </Button>
              <p className="text-center text-[13px] text-muted">{t('review.moderation')}</p>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
