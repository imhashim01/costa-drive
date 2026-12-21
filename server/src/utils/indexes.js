import { syncAllIndexes } from '../config/db.js';

/** Loads every model, then creates its indexes. Used by the setup scripts (never on each request). */
export async function ensureIndexes() {
  await Promise.all(
    ['Admin', 'Booking', 'PricingConfig', 'Route', 'Service', 'SiteSettings', 'Testimonial', 'Vehicle'].map((m) => import(`../models/${m}.js`)),
  );
  return syncAllIndexes();
}
