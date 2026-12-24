# COSTA DRIVE — Taxi booking website (MERN)

Production-ready MERN implementation of the approved COSTA DRIVE prototype (costa-drive.edgeone.dev):
public multilingual website, real booking requests stored in MongoDB, and a secure admin dashboard.

> **Status:** code complete. Before going live, the business must provide the items in
> [What still needs to be configured](#what-still-needs-to-be-configured). No prices, phone numbers,
> reviews or legal data have been invented.

---

## 1. What was found (Phase 1)

- `D:\Costa drive` was empty, so the deployed prototype was used as the design reference.
- The prototype is a **React + Vite + Tailwind CSS v4** single-page build (one inlined HTML file),
  using **Manrope Variable**, **lucide** icons and **Framer Motion**-style reveal animations.
- Design tokens reused exactly: navy `#101d2b`, gold `#f5b82e`, mist `#f7f8fa`, line `#e4e8ee`,
  muted `#5b6878`, card/float shadows, 24–28 px radii, Ken Burns hero.
- Sections reproduced: hero + quick-booking widget, services bento grid, airport feature, tariffs
  with “frequent routes”, fleet, about/benefits, service-zones map, testimonials, booking CTA,
  contact, footer, floating call/WhatsApp buttons.
- The prototype had **no backend**: its forms did not save anything and its photos are inlined.
- Client feedback applied: contact **by phone + WhatsApp** (email hidden by default); bookings are
  **sent via WhatsApp** (saved first, then WhatsApp opens with the booking text); **fare by
  taxímetro** (no prices on the site by default); **1–8 passengers**; pickups at **Empuriabrava,
  Castelló d’Empúries and the Girona, Barcelona-El Prat and Perpignan airports** (configurable);
  languages **ES, CA, EN, FR, DE, RU, NL** with flags; the client's own Opel Insignia photos; popular
  destinations (Skydive, Butterfly Park, Sikim) with photos.

## 2. Architecture

```
costa-drive/
  client/                 React 19 + Vite 8 + Tailwind v4 (public site + /admin, admin lazy-loaded)
    src/
      components/         UI kit (Button, Field, Modal, Toasts…), Seo, CookieConsent, FareDisplay
      components/admin/   Admin form controls (localized fields, image upload…)
      config/ context/    API/site config · SiteData (public content) · Auth (admin session)
      hooks/ i18n/        useFareQuote · translations (es source, ca/en/fr/nl)
      layouts/ sections/  Header/Footer/PublicLayout · homepage sections
      pages/ pages/admin/ Public pages · admin pages
      services/ utils/    axios client & API wrappers · formatting, contact links, storage
    scripts/generate-sitemap.mjs   writes dist/sitemap.xml + robots Sitemap line after build
  server/                 Node + Express 5 + Mongoose 8
    src/
      config/             env validation (zod) · DB connection
      controllers/        auth, bookings, content (CRUD), stats, media
      middleware/         auth (JWT cookie + roles), security (rate limits, sanitizer, CSRF), validation, errors
      models/             Admin, Booking, Service, Vehicle, Route, PricingConfig, SiteSettings, Testimonial
      services/           booking rules, pricing engine, email, references, GridFS media
      validators/         zod schemas for every request
      scripts/            createAdmin (one-time setup), seedDemo (local demo content)
    test/                 unit, HTTP and end-to-end API tests (node:test + supertest)
```

### API (all errors: `{ error: { code, message, details? } }`)

| Method | Path | Access |
| --- | --- | --- |
| POST | /api/auth/login · /api/auth/logout | public (rate-limited) |
| GET | /api/auth/me · POST /api/auth/logout-all · /api/auth/change-password | admin |
| POST | /api/bookings | public — create booking request |
| POST | /api/bookings/quote | public — server-side fare quote |
| GET | /api/bookings/reference/:reference?email= | public — needs reference **and** email |
| GET/PATCH/DELETE | /api/bookings, /api/bookings/:id | staff+ (DELETE: owner/admin) |
| GET | /api/services, /api/services/:slug, /api/vehicles, /api/pricing, /api/settings, /api/testimonials | public (active content only) |
| GET/POST/PATCH/DELETE | /api/admin/services · /vehicles · /testimonials · /pricing (routes) | owner/admin |
| GET/PATCH | /api/admin/pricing/config · /api/admin/settings | owner/admin |
| GET | /api/admin/dashboard/stats · /api/admin/bookings/export.csv | staff+ |
| POST | /api/admin/media (image upload) · GET /api/media/:id | owner/admin · public |
| GET | /api/health | public |

Roles: **owner** (created by the setup script), **admin** (everything), **staff** (bookings only, no deletes/content).

## 3. Running locally

Requirements: Node ≥ 22.9, and MongoDB (local `mongod` or a free MongoDB Atlas cluster).

```bash
npm run install:all                 # installs server + client
cp server/.env.example server/.env  # Windows: copy server\.env.example server\.env
# edit server/.env → MONGODB_URI and JWT_SECRET (see the comment for a generator)

cd server
npm run create-admin                # asks for email + password (min. 12 chars, Aa1)
npm run seed:demo                   # OPTIONAL: prototype demo content (flagged DEMO, no prices)
                                    # after an update: npm run seed:demo -- --reset
                                    # (replaces demo content, keeps your phone/WhatsApp)
npm run dev                         # API on http://localhost:5000

cd ../client
npm run dev                         # site on http://localhost:5173 (proxies /api → :5000)
```

Admin panel: http://localhost:5173/admin

### Tests

```bash
cd server && npm test
```

- **Unit + HTTP tests** (pricing engine, timezones, references, CSV injection, image sniffing,
  validation, auth/CSRF/CORS/rate limiting, NoSQL-injection stripping) run anywhere.
- **End-to-end API tests** (`test/api.test.js`: login & lockout, bookings, idempotency, business
  rules, lookup privacy, price snapshots, admin CRUD, roles, CSV, stats, GridFS uploads) need MongoDB:
  `mongodb-memory-server` downloads a MongoDB binary on first run, or set `TEST_MONGODB_URI`.
  If neither is available those tests are reported as **skipped**, never as passed.

## 4. Booking & pricing rules

- A booking is **saved first**, gets a reference `CD-YYMMDD-XXXXX`, status **Pending**; only then is
  the confirmation page shown. A client-generated idempotency key makes double-submits return the
  same booking.
- Server checks: required fields, email/phone formats, future date + minimum lead time, max days
  ahead, return after outbound, max passengers, vehicle capacity, child seats, pickup restricted to
  places marked “Recogida”, privacy consent, honeypot.
- Statuses: Pending → Confirmed / Rejected / Cancelled; Completed only from Confirmed. Each change
  stores a timestamp (`confirmedAt`, `cancelledAt`, …) and a history entry with the admin and note.
- **Pricing** is always calculated on the server and **snapshotted** in the booking:
  0. **Default: “Según taxímetro”** (Admin → Tarifas → Cómo se cobra). No amount is shown; the
     fare is the official meter fare in the car. Switch to “Precios fijos / estimaciones” to use 1–3.
  1. an active **fixed route** (origin/destination, optional vehicle category) → “Precio de ruta”;
  2. otherwise, if estimates are enabled and base fare + €/km are set and both places have
     coordinates → “Precio estimado” (straight-line distance × road factor, category multiplier,
     minimum fare, night %, extra passengers, child seats, extra fees);
  3. otherwise → **“Solicita presupuesto para tu trayecto.”**
  The admin can then record a separate **confirmed fare**. Changing tariffs never alters existing bookings.
- **Emails** (nodemailer/SMTP): admin alert + customer “request received — not confirmed yet”
  (ES/CA/EN/FR/DE/RU/NL). Email is optional for customers; without one the customer email is skipped
  (`no_email`). The real outcome (`sent`, `failed`, `not_configured`, `no_email`) is stored per booking and
  shown in the admin; the confirmation page only says an email was sent if it really was.
- **Booking via WhatsApp**: when a WhatsApp number is set (Admin → Ajustes → Contacto), the booking
  form shows **“Enviar por WhatsApp”**. The booking is first saved in MongoDB (channel `whatsapp`,
  phone optional), then WhatsApp opens with the full booking text (reference, pickup, destination,
  date, passengers, flight, notes, name) to the business number; the customer presses Send. The
  confirmation page has a button to open WhatsApp again. Without a WhatsApp number the form falls
  back to a normal request (phone required). The confirmation page reloads by a private access token.

## 5. Security

- bcrypt (cost 12) password hashes; no public registration; first admin via CLI script only.
- JWT (HS256, issuer/audience, 8 h) in an **httpOnly** cookie scoped to `/api`; `tokenVersion`
  revokes all sessions on password change / “close all sessions”.
- Account lock after 5 failed logins (15 min) + login rate limit; generic errors and constant-time
  response for unknown emails.
- CSRF: unsafe cookie-authenticated requests require an allowed `Origin` and the
  `X-Requested-With: costa-drive` header (blocked cross-site by CORS preflight).
- Strict CORS allow-list, Helmet headers (API CSP `default-src 'none'`), 100 KB JSON limit,
  rate limits (global, booking, quote, lookup, login).
- Input: `$`/dotted keys stripped from every body/query, zod validation with unknown-key rejection
  on admin updates, regex-escaped search, CSV formula-injection neutralised.
- Uploads: JPG/PNG/WebP only, verified by **magic bytes**, size-limited, stored in GridFS with random names.
- Production start-up refuses unsafe config (non-secure cookies, placeholder secret, localhost CLIENT_URL).

## 6. GDPR / Spanish requirements (not legal advice)

- Cookie banner with **equal “Accept all” / “Necessary only”** buttons and per-category settings;
  consent stored locally. **No analytics or advertising scripts are installed**; a hook is ready
  to load them only after consent.
- Booking form: layered privacy notice, mandatory consent checkbox; acceptance time and policy
  version stored with each booking. Data minimisation (no payment data, no account required).
- Customer data only through authenticated admin endpoints; public lookup needs reference + email.
- Self-hosted fonts (no Google Fonts requests).
- Privacy policy, cookie policy and legal notice (LSSI-CE) are **templates with highlighted gaps**
  and a visible “provisional text” banner until “Textos legales revisados” is ticked in the admin.
  They must be completed and reviewed by the client and a qualified professional. A cookie banner
  does not by itself make the site compliant.

## 7. SEO

Per-page titles, descriptions, canonical URLs, Open Graph/Twitter tags, `TaxiService` JSON-LD built
only from configured data, `Service` JSON-LD on service pages, `sitemap.xml` generated at build,
`robots.txt` (admin disallowed), semantic HTML, lazy images, code-split admin.
Note: it is a client-rendered SPA; Google renders JS, but for maximum local-SEO you could add
prerendering later. Language is not in the URL (no hreflang) — see assumptions.

## 8. Deployment

### Option A: Vercel, website + API in ONE project (lowest usage)

The repository root contains `vercel.json` and `api/index.js`, so a single Vercel project serves the
React site (static files from the CDN) **and** the Express API (one Vercel Function at `/api/*`) on
the same domain.

**1. MongoDB Atlas**: create the cluster and a database user. Network Access → allow `0.0.0.0/0`
(Vercel functions have no fixed IP; the password protects the database). Note the cluster's region.

**2. Vercel → Add New Project →** import the repo. **Root Directory: leave empty** (repository root).
Framework preset: *Other*. Install/build/output are read from `vercel.json`. Environment variables:

```
NODE_ENV=production
MONGODB_URI=mongodb+srv://…            # production database
JWT_SECRET=<48+ random characters>      # node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
CLIENT_URL=https://www.your-domain.es  # the public domain (the *.vercel.app addresses are accepted automatically)
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
VITE_SITE_URL=https://www.your-domain.es
# leave VITE_API_URL EMPTY: the API is on the same domain
# EMAIL_* optional
```

**3. Function region**: Project → Settings → Functions → Region: choose the region **closest to your
Atlas cluster** (e.g. Atlas Frankfurt → `fra1`, Paris → `cdg1`, AWS N. Virginia → `iad1`). Every
database query then takes ~1–2 ms instead of ~80–100 ms.

**4. Once, from your PC** with the production `MONGODB_URI` in `server/.env`:
```
cd server
npm run create-admin        # also creates the database indexes
npm run seed:demo           # optional starting content (pickup points, destinations, contact…)
```
Then in Admin: delete the demo testimonials and review every item marked DEMO.
After future updates that add indexes: `npm run db:indexes`.

To apply the client's content changes to a live database without touching what was edited in the admin
(fare corrections, removed fares, Chinese texts): `npm run update:content` shows what would change, and
`npm run update:content -- --apply` saves it. Safe to run more than once. Do not use `seed:demo -- --reset`
on a live site: it replaces the site texts.

### Why it uses very little Vercel usage (Fluid Active CPU, Fast Origin Transfer, Fast Data Transfer)
- **Same domain** for site and API → no CORS pre-flight requests (they would double the function calls).
- **Public data is CDN-cached**: `/api/site` returns settings, services, fleet, pricing and reviews in
  ONE request with `s-maxage=300, stale-while-revalidate=86400`. Nearly all visits are answered by
  the CDN without running the function or touching MongoDB. Admin edits appear within ~5 minutes.
- **Uploaded images** (`/api/media/:id`) are immutable and CDN-cached for a year: each is read from
  MongoDB once per CDN region, not once per visitor.
- **Photos**: every site photo has a WebP copy (~50% smaller; cards capped at 1200 px) served via
  `<picture>`, all lazy-loaded except the hero. Admin uploads are resized **in the browser** to
  1600 px WebP before upload (no server CPU; stays under Vercel's 4.5 MB body limit).
  After adding photos to `client/public/images`, run `npm install --no-save sharp && npm run images`.
- **Taximeter mode** makes no fare-quote calls while the customer types.
- **Database**: one cached connection per function instance (Fluid compute reuses it), small pool,
  and no index building on cold starts.
- JS/CSS have hashed names and are cached for a year; `/images` for a week; the admin panel is a
  separate chunk only admins download. There is no polling and no scheduled job.

### Option B: two separate Vercel projects (website and API)

Both projects are created from the same GitHub repo:

| | Frontend project | API project |
|---|---|---|
| Root Directory | `client` | `server` |
| Framework | Vite | Other (`server/vercel.json` sets everything) |
| Node.js | 22.x | 22.x |
| Env | `VITE_API_URL=https://<api-domain>`<br>`VITE_SITE_URL=https://<site-domain>` | `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`,<br>`CLIENT_URL=https://<site-domain>`, `COOKIE_SECURE=true`,<br>`COOKIE_SAMESITE=none` (while on *.vercel.app; `lax` with your own domains) |

- Public GET requests carry no custom header, so the browser sends them without a CORS pre-flight;
  pre-flights for bookings/admin writes are re-used for 2 hours. The CDN caching above still applies.
- **Admin login across two *.vercel.app addresses uses third-party cookies**, which Safari (iPhone,
  Mac) blocks. Use your own domain for both — e.g. `www.costadrive.es` (frontend) and
  `api.costadrive.es` (API) — then set `COOKIE_SAMESITE=lax` and the admin works in every browser.
- Set the API project's Function Region close to the Atlas cluster.

### Alternative: API on Render, site on Vercel
`render.yaml` is still included (root `server`, start `npm start`, health `/api/health`). Then set
`VITE_API_URL=https://<api-host>`, `TRUST_PROXY=1`, and use `client` as the Vercel root directory.

## What still needs to be configured

| Item | Where |
| --- | --- |
| Real phone, WhatsApp, (optional) email, hours, address | Admin → Ajustes → Contacto / Empresa |
| Legal company data (razón social, NIF, licence), legal texts review | Admin → Ajustes → Empresa / SEO y legal |
| Confirmed service areas and pickup places | Admin → Ajustes → Lugares |
| Fare mode (taxímetro by default) or real prices | Admin → Tarifas |
| Real services, vehicles, photos | Admin → Servicios / Flota (demo items are flagged DEMO) |
| Real, consented testimonials (delete the demo ones) | Admin → Opiniones |
| Photos for hero/about/CTA | `client/public/images/` (see its README) or admin uploads |
| SMTP credentials — **email is currently NOT configured** | `server/.env` `EMAIL_*` |
| Domain, `VITE_SITE_URL`, `CLIENT_URL`, `seo.siteUrl` | Vercel env + Admin → Ajustes → SEO |
| Native-speaker review of CA/FR/DE/RU/NL translations | `client/src/i18n/locales/` |
| Large vehicle for 5–8 passengers (the demo van is a placeholder) | Admin → Flota |

## Assumptions (configurable, not invented business rules)

- Pickup restriction applies to the outbound pickup; return trips may start at the destination.
- Minimum lead time 60 min, bookings up to 365 days ahead, 1–8 passengers, 3 child seats — all editable.
- The Opel Insignia seats 4; groups of 5–8 need the large vehicle (to be confirmed by the business).
- Fixed route prices are per one-way trip; “Ida y vuelta” doubles them.
- Estimates use straight-line distance × road factor (1.3); they are always labelled as estimates.
- Admin interface is Spanish only; legal pages are Spanish with a notice in other languages.
- Status changes do not email the customer automatically (the business contacts them directly).
