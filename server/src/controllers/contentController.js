import { PricingConfig } from '../models/PricingConfig.js';
import { Route } from '../models/Route.js';
import { Service } from '../models/Service.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Booking } from '../models/Booking.js';
import { Testimonial, reviewStats } from '../models/Testimonial.js';
import { Vehicle } from '../models/Vehicle.js';
import { notFound } from '../utils/errors.js';

// ---------- Public read endpoints (only active/published content) ----------

// Browser keeps public data 60 s; Vercel's CDN keeps it 5 min (s-maxage) and serves a stale copy
// while it refreshes in the background. Most visits never reach the function or the database.
// Admin edits show up within ~5 minutes.
export const PUBLIC_CACHE = 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400';
const cachePublic = (res) => res.setHeader('Cache-Control', PUBLIC_CACHE);

const servicesData = async () => Service.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 });
const vehiclesData = async () => Vehicle.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 });
// Only approved, real reviews (demo entries are never shown).
const testimonialsData = async () =>
  Testimonial.find({ published: true, isDemo: { $ne: true } }).sort({ sortOrder: 1, createdAt: -1 }).limit(12);

async function pricingData() {
  const [config, routes] = await Promise.all([PricingConfig.getSingleton(), Route.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 })]);
  return {
    currency: config.currency,
    fareMode: config.fareMode || 'meter',
    estimatesEnabled: Boolean(config.fareMode === 'tariffs' && config.estimatesEnabled && config.baseFare != null && config.perKm != null),
    minimumFare: config.minimumFare,
    disclaimer: config.disclaimer,
    routes: routes.map((r) => ({
      id: r.id,
      origin: r.origin,
      destination: r.destination,
      vehicleCategory: r.vehicleCategory,
      fixedFare: r.fixedFare,
      fareNight: r.fareNight,
      featured: r.featured,
      isDemo: r.isDemo,
    })),
  };
}

async function settingsData() {
  const s = await SiteSettings.getSingleton();
  const out = s.toJSON();
  delete out.key;
  delete out.legal?.dpoContact;
  return out;
}

export async function listServices(_req, res) {
  cachePublic(res);
  res.json({ items: await servicesData() });
}

export async function getService(req, res) {
  const item = await Service.findOne({ slug: req.params.slug, active: true });
  if (!item) throw notFound('Servicio no encontrado.');
  cachePublic(res);
  res.json({ item });
}

export async function listVehicles(_req, res) {
  cachePublic(res);
  res.json({ items: await vehiclesData() });
}

export async function listTestimonials(_req, res) {
  cachePublic(res);
  const [items, stats] = await Promise.all([testimonialsData(), reviewStats()]);
  res.json({ items, stats });
}

/** Public pricing info: featured routes and whether estimates are available. Never exposes inactive rules. */
export async function getPricing(_req, res) {
  cachePublic(res);
  res.json(await pricingData());
}

export async function getSettings(_req, res) {
  cachePublic(res);
  res.json({ settings: await settingsData() });
}

/**
 * Everything the public site needs in ONE request (instead of five): one function call per
 * cache refresh, and the CDN serves it to everyone else.
 */
export async function getSite(_req, res) {
  const [settings, services, vehicles, pricing, testimonials, reviews] = await Promise.all([
    settingsData(),
    servicesData(),
    vehiclesData(),
    pricingData(),
    testimonialsData(),
    reviewStats(),
  ]);
  cachePublic(res);
  res.json({ settings, services, vehicles, pricing, testimonials, reviews });
}

/**
 * A customer leaves a review from the website. It is saved hidden; the business approves it in
 * Admin → Opiniones. With the reference of a completed trip it is marked "verified" automatically.
 */
export async function submitReview(req, res) {
  const { website, consent, bookingReference, ...data } = req.body;
  if (website) return res.status(201).json({ ok: true }); // honeypot filled in: a bot, silently ignored
  let verified = false;
  if (bookingReference) {
    verified = Boolean(await Booking.exists({ reference: bookingReference, status: 'completed' }));
  }
  await Testimonial.create({ ...data, bookingReference, verified, origin: 'customer', source: 'Web', published: false });
  res.status(201).json({ ok: true });
}

// ---------- Admin CRUD factory ----------

export function crud(Model, { sort = { sortOrder: 1, createdAt: 1 } } = {}) {
  return {
    async list(_req, res) {
      res.json({ items: await Model.find().sort(sort) });
    },
    async create(req, res) {
      const item = await Model.create(req.body);
      res.status(201).json({ item });
    },
    async update(req, res) {
      const item = await Model.findById(req.validParams.id);
      if (!item) throw notFound();
      item.set(req.body);
      // Editing real content (not just visibility/order) means the item is no longer demonstration data.
      const contentEdit = Object.keys(req.body).some((k) => !['active', 'published', 'featured', 'sortOrder'].includes(k));
      if (item.isDemo && contentEdit) item.isDemo = false;
      await item.save();
      res.json({ item });
    },
    async remove(req, res) {
      const r = await Model.deleteOne({ _id: req.validParams.id });
      if (!r.deletedCount) throw notFound();
      res.status(204).end();
    },
  };
}

export const serviceCrud = crud(Service);
export const vehicleCrud = crud(Vehicle);
export const routeCrud = crud(Route);
export const testimonialCrud = crud(Testimonial, { sort: { sortOrder: 1, createdAt: -1 } });

export async function getPricingConfig(_req, res) {
  res.json({ config: await PricingConfig.getSingleton() });
}

export async function updatePricingConfig(req, res) {
  const config = await PricingConfig.getSingleton();
  config.set(req.body);
  await config.save();
  res.json({ config });
}

export async function getAdminSettings(_req, res) {
  res.json({ settings: await SiteSettings.getSingleton() });
}

export async function updateSettings(req, res) {
  const s = await SiteSettings.getSingleton();
  for (const [section, value] of Object.entries(req.body)) {
    if (Array.isArray(value)) s.set(section, value);
    else s.set(section, { ...(s.toObject()[section] || {}), ...value });
  }
  s.isDemo = false;
  await s.save();
  res.json({ settings: s });
}
