// Public, non-secret configuration only. Business details (phone, WhatsApp, address…)
// are NOT hard-coded: they come from the API (/api/settings) and are edited in /admin.
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');

/** Resolves image paths: /api/media/... must point at the API host in production. */
export function assetUrl(path) {
  if (!path) return '';
  if (path.startsWith('/api/')) return `${API_URL}${path}`;
  return path;
}

export const COUNTRY_CODES = [
  { code: '+34', label: 'ES +34' },
  { code: '+33', label: 'FR +33' },
  { code: '+31', label: 'NL +31' },
  { code: '+32', label: 'BE +32' },
  { code: '+49', label: 'DE +49' },
  { code: '+44', label: 'UK +44' },
  { code: '+39', label: 'IT +39' },
  { code: '+41', label: 'CH +41' },
  { code: '+351', label: 'PT +351' },
  { code: '+353', label: 'IE +353' },
  { code: '+43', label: 'AT +43' },
  { code: '+45', label: 'DK +45' },
  { code: '+46', label: 'SE +46' },
  { code: '+47', label: 'NO +47' },
  { code: '+48', label: 'PL +48' },
  { code: '+1', label: 'US/CA +1' },
];
