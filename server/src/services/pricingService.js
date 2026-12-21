import { PricingConfig } from '../models/PricingConfig.js';
import { Route, normalizePlace } from '../models/Route.js';
import { SiteSettings } from '../models/SiteSettings.js';

const round2 = (n) => Math.round(n * 100) / 100;

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function minutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function isNightTime(time, start, end) {
  if (!time) return false;
  const t = minutes(time);
  const s = minutes(start);
  const e = minutes(end);
  return s <= e ? t >= s && t < e : t >= s || t < e;
}

function findRoute(routes, pickupKey, destinationKey, category) {
  const matches = routes.filter(
    (r) =>
      (r.originKey === pickupKey && r.destinationKey === destinationKey) ||
      (r.bidirectional && r.originKey === destinationKey && r.destinationKey === pickupKey),
  );
  return matches.find((r) => r.vehicleCategory === category) || matches.find((r) => r.vehicleCategory === 'any') || null;
}

/**
 * Pure fare calculation. Returns a pricing snapshot:
 *   type 'fixed'    — a route price configured by the business
 *   type 'estimate' — calculated from configured tariffs (clearly not a confirmed fare)
 *   type 'quote'    — not enough information: "Solicita presupuesto"
 * Nothing is invented: missing amounts always lead to 'quote'.
 */
export function calculateFare({ pickup, destination, passengers = 1, category = 'standard', tripType = 'one_way', childSeats = 0, time }, { config, routes, places }) {
  const currency = config?.currency || 'EUR';
  const quote = (note = '') => ({ type: 'quote', amount: null, currency, breakdown: [], routeId: null, distanceKm: null, note, computedAt: new Date() });
  if ((config?.fareMode ?? 'meter') === 'meter') {
    return { type: 'meter', amount: null, currency, breakdown: [], routeId: null, distanceKm: null, note: 'Tarifa oficial según taxímetro', computedAt: new Date() };
  }
  if (!pickup || !destination) return quote();

  const pk = normalizePlace(pickup);
  const dk = normalizePlace(destination);
  const legs = tripType === 'return' ? 2 : 1;
  const extras = [];

  if (config?.childSeatFee != null && childSeats > 0) extras.push({ label: `Sillas infantiles × ${childSeats}`, amount: round2(config.childSeatFee * childSeats * legs) });
  for (const fee of config?.additionalFees || []) if (fee.active && fee.amount > 0) extras.push({ label: fee.label, amount: round2(fee.amount * legs) });

  const route = findRoute(routes.filter((r) => r.active), pk, dk, category);
  if (route) {
    if (route.fixedFare == null) return { ...quote('Ruta con precio a consultar'), routeId: route._id };
    const breakdown = [{ label: legs === 2 ? 'Tarifa de ruta (ida y vuelta)' : 'Tarifa de ruta', amount: round2(route.fixedFare * legs) }, ...extras];
    return {
      type: 'fixed',
      amount: round2(breakdown.reduce((s, b) => s + b.amount, 0)),
      currency,
      breakdown,
      routeId: route._id,
      distanceKm: null,
      note: '',
      computedAt: new Date(),
    };
  }

  if (!config?.estimatesEnabled || config.baseFare == null || config.perKm == null) return quote();
  const from = places.find((p) => normalizePlace(p.name) === pk);
  const to = places.find((p) => normalizePlace(p.name) === dk);
  if (!from || !to || from.lat == null || from.lng == null || to.lat == null || to.lng == null) return quote();

  const distanceKm = round2(haversineKm(from, to) * (config.roadFactor || 1.3));
  const multiplier = config.categoryMultipliers?.[category] ?? 1;
  let leg = (config.baseFare + config.perKm * distanceKm) * multiplier;
  if (config.minimumFare != null) leg = Math.max(leg, config.minimumFare);
  const breakdown = [{ label: `Trayecto estimado (~${Math.round(distanceKm)} km)${legs === 2 ? ' × 2' : ''}`, amount: round2(leg * legs) }];

  if (config.nightSurchargePercent && isNightTime(time, config.nightStart, config.nightEnd)) {
    breakdown.push({ label: `Suplemento nocturno (${config.nightSurchargePercent}%)`, amount: round2(leg * (config.nightSurchargePercent / 100)) });
  }
  if (config.extraPassengerFee != null && passengers >= config.extraPassengerFrom) {
    const extra = passengers - config.extraPassengerFrom + 1;
    breakdown.push({ label: `Pasajeros adicionales × ${extra}`, amount: round2(config.extraPassengerFee * extra * legs) });
  }
  breakdown.push(...extras);
  const total = breakdown.reduce((s, b) => s + b.amount, 0);
  return {
    type: 'estimate',
    amount: Math.round(total), // estimates are shown rounded to whole euros
    currency,
    breakdown,
    routeId: null,
    distanceKm,
    note: 'Precio estimado, sujeto a confirmación',
    computedAt: new Date(),
  };
}

/** Loads current tariffs and computes a fare on the server (the client never supplies prices). */
export async function quoteFare(input) {
  const [config, routes, settings] = await Promise.all([PricingConfig.getSingleton(), Route.find({ active: true }).lean(), SiteSettings.getSingleton()]);
  return calculateFare(input, { config, routes, places: settings.places || [] });
}
