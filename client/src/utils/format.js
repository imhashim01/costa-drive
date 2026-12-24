const LOCALE_TAG = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB', fr: 'fr-FR', de: 'de-DE', ru: 'ru-RU', nl: 'nl-NL', zh: 'zh-CN' };

export function formatMoney(amount, currency = 'EUR', lang = 'es', { decimals } = {}) {
  if (amount === null || amount === undefined) return '';
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(LOCALE_TAG[lang] || 'es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals ?? (whole ? 0 : 2),
    maximumFractionDigits: decimals ?? (whole ? 0 : 2),
  }).format(amount);
}

/** Formats a YYYY-MM-DD string without timezone shifts. */
export function formatDate(dateStr, lang = 'es', opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALE_TAG[lang] || 'es-ES', { ...opts, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatDateTime(iso, lang = 'es') {
  if (!iso) return '';
  return new Intl.DateTimeFormat(LOCALE_TAG[lang] || 'es-ES', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid' }).format(new Date(iso));
}

/** Today in Europe/Madrid as YYYY-MM-DD (the business's timezone, used for min dates). */
export function todayMadrid() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export function normalizePlace(s = '') {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`´]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
