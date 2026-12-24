import { useLocation } from 'react-router-dom';
import { SITE_URL } from '../config/site.js';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';

/**
 * Per-page <title>, description, canonical and Open Graph tags.
 * React 19 hoists these elements into <head> automatically.
 */
export function Seo({ title, description, image = '/images/hero.jpg', noindex = false, jsonLd }) {
  const { pathname } = useLocation();
  const { lang, L } = useI18n();
  const { settings } = useSiteData();
  const brand = settings?.company?.brandName || 'Taxi Selva';
  const fullTitle = title ? `${title} · ${brand}` : `${brand} · Taxi Costa Brava`;
  const desc = description || L(settings?.seo?.defaultDescription) || '';
  const base = settings?.seo?.siteUrl || SITE_URL;
  const canonical = `${base}${pathname === '/' ? '' : pathname}`;
  const img = image?.startsWith('http') ? image : `${base}${image}`;
  return (
    <>
      <title>{fullTitle}</title>
      {desc && <meta name="description" content={desc} />}
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={brand} />
      <meta property="og:title" content={fullTitle} />
      {desc && <meta property="og:description" content={desc} />}
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={img} />
      <meta property="og:locale" content={{ es: 'es_ES', ca: 'ca_ES', en: 'en_GB', fr: 'fr_FR', de: 'de_DE', ru: 'ru_RU', nl: 'nl_NL', zh: 'zh_CN' }[lang]} />
      <meta name="twitter:card" content="summary_large_image" />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </>
  );
}

/** LocalBusiness/TaxiService structured data built only from configured (real) fields. */
export function businessJsonLd(settings, L) {
  if (!settings) return null;
  const base = settings.seo?.siteUrl || SITE_URL;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'TaxiService',
    name: settings.company?.brandName || 'Taxi Selva',
    url: base,
    image: `${base}/images/hero.jpg`,
  };
  const desc = L(settings.seo?.defaultDescription);
  if (desc) data.description = desc;
  if (settings.contact?.phone) data.telephone = settings.contact.phone;
  if (settings.contact?.email && settings.contact?.showEmail) data.email = settings.contact.email;
  if (settings.company?.address) data.address = { '@type': 'PostalAddress', streetAddress: settings.company.address, addressCountry: 'ES' };
  const areas = settings.seo?.areaServed?.length ? settings.seo.areaServed : (settings.places || []).filter((p) => p.pickupAllowed).map((p) => p.name);
  if (areas.length) data.areaServed = areas.map((name) => ({ '@type': 'Place', name }));
  if (settings.contact?.available24h) {
    data.openingHoursSpecification = { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' };
  }
  const sameAs = Object.values(settings.social || {}).filter(Boolean);
  if (sameAs.length) data.sameAs = sameAs;
  return data;
}
