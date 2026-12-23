import { useId } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';

/** Read-only stars, e.g. 4.6 → four full stars and a 60 % star. `value` null = outlined stars. */
export function Stars({ value = null, size = 'size-4', className = '', label }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = value == null ? 0 : Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className={`relative ${size}`} aria-hidden="true">
            <Star className={`absolute inset-0 ${size} text-gold`} strokeWidth={1.8} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={`${size} fill-gold text-gold`} strokeWidth={1.8} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Star picker for the review form: a real radio group (keyboard and screen-reader friendly). */
export function StarInput({ value, onChange, label, labels, error }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 block text-[13px] font-semibold text-navy/75">
        {label} <span className="text-gold-600" aria-hidden="true">*</span>
      </legend>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer rounded-lg p-1 transition hover:scale-110 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gold/40">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={labels?.[n - 1] || `${n}`} />
            <Star className={`size-9 ${n <= (value || 0) ? 'fill-gold text-gold' : 'text-navy/25'}`} strokeWidth={1.6} aria-hidden="true" />
          </label>
        ))}
        {value > 0 && <span className="ml-2 text-[14px] font-bold text-navy/70">{labels?.[value - 1]}</span>}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[13px] font-semibold text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/**
 * Which rating to show at the top of the site. Uses the business's Google rating when the owner has
 * entered it (Admin → Ajustes → Redes sociales); otherwise approved reviews from this website.
 * Returns null when there is no real rating yet — the site never shows invented numbers.
 */
export function displayRating(settings, reviews) {
  const g = settings?.googleReviews;
  if (g?.rating >= 1 && g?.count > 0) return { average: g.rating, count: g.count, source: 'google', url: settings?.social?.google || '' };
  if (reviews?.count > 0) return { average: reviews.average, count: reviews.count, source: 'site' };
  return null;
}

/** Google rating → opens the Google profile; website reviews → jumps to the reviews section. */
export function RatingLink({ rating, className, children }) {
  if (rating.source === 'google' && rating.url) {
    return (
      <a href={rating.url} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to="/#opiniones" onClick={() => document.getElementById('opiniones')?.scrollIntoView({ behavior: 'smooth' })} className={className}>
      {children}
    </Link>
  );
}
