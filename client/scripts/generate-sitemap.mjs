// Writes dist/sitemap.xml and appends the Sitemap line to dist/robots.txt after `vite build`.
// Service detail pages are included when the API is reachable at build time (VITE_API_URL).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const dist = resolve(import.meta.dirname, '../dist');
const site = (process.env.VITE_SITE_URL || '').replace(/\/$/, '');
const api = (process.env.VITE_API_URL || '').replace(/\/$/, '');

if (!existsSync(dist)) process.exit(0);
if (!site) {
  console.warn('[sitemap] VITE_SITE_URL is not set: sitemap.xml not generated.');
  process.exit(0);
}

const paths = ['/', '/servicios', '/tarifas', '/flota', '/nosotros', '/contacto', '/reservar', '/valorar', '/aviso-legal', '/privacidad', '/cookies'];
if (api) {
  try {
    const res = await fetch(`${api}/api/services`, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const { items } = await res.json();
      for (const s of items) paths.push(`/servicios/${s.slug}`);
    }
  } catch (e) {
    console.warn(`[sitemap] Could not fetch services (${e.message}); static pages only.`);
  }
}

const today = new Date().toISOString().slice(0, 10);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${site}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod><priority>${p === '/' ? '1.0' : p.startsWith('/servicios') || p === '/reservar' ? '0.8' : '0.5'}</priority></url>`).join('\n')}
</urlset>
`;
writeFileSync(resolve(dist, 'sitemap.xml'), xml);
const robotsPath = resolve(dist, 'robots.txt');
const robots = readFileSync(robotsPath, 'utf8').replace(/\n# Sitemap URL.*\n?/, '\n');
writeFileSync(robotsPath, `${robots.trim()}\nSitemap: ${site}/sitemap.xml\n`);
console.log(`[sitemap] ${paths.length} URLs written.`);
