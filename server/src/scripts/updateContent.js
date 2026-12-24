/**
 * Applies the client's latest content changes to an existing database, WITHOUT touching
 * anything else that was edited in the admin panel (contact details, Google rating, texts…).
 *
 *   npm run update:content            → shows what would change (nothing is written)
 *   npm run update:content -- --apply → writes the changes
 *
 * What it does:
 *   1. Fare changes asked for by the client (see FARE_CHANGES below).
 *   2. Deletes fares the client removed (REMOVED_FARES in seedDemo.js).
 *   3. Adds the Chinese (zh) text to services, vehicles and site texts, only where the
 *      Chinese field is still empty and the Spanish text is the original one.
 * It is safe to run more than once.
 */
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Route, normalizePlace } from '../models/Route.js';
import { Service } from '../models/Service.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Vehicle } from '../models/Vehicle.js';
import { REMOVED_FARES } from './seedDemo.js';
import { ZH } from './zhTexts.js';

// Price changes from the client (24 Dec 2026). Origin is Empuriabrava for all of them.
export const FARE_CHANGES = [{ destination: 'Roses Almadrava', fixedFare: 28, fareNight: 32 }];

/** Collects { 'path.to.field.zh': '中文' } for every localized object whose zh is empty. */
export function zhPatches(obj, base = '') {
  const out = {};
  const walk = (o, path) => {
    if (!o || typeof o !== 'object' || o instanceof Date) return;
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${path}${path ? '.' : ''}${i}`));
    if (typeof o.es === 'string' && 'en' in o) {
      const zh = ZH[o.es.trim()];
      if (zh && !o.zh) out[`${path}.zh`] = zh;
      return;
    }
    for (const [k, v] of Object.entries(o)) if (k !== '_id') walk(v, `${path}${path ? '.' : ''}${k}`);
  };
  walk(obj, base);
  return out;
}

export async function updateContent({ apply = false } = {}) {
  const log = [];
  const origin = normalizePlace('Empuriabrava');

  for (const f of FARE_CHANGES) {
    const route = await Route.findOne({ originKey: origin, destinationKey: normalizePlace(f.destination) });
    if (!route) {
      log.push(`Tarifa no encontrada (añádela en Admin → Tarifas): ${f.destination}`);
      continue;
    }
    if (route.fixedFare === f.fixedFare && route.fareNight === f.fareNight) {
      log.push(`Sin cambios: ${route.destination} ${f.fixedFare} € / ${f.fareNight} €`);
      continue;
    }
    log.push(`Tarifa ${route.destination}: ${route.fixedFare} € / ${route.fareNight} € → ${f.fixedFare} € / ${f.fareNight} €`);
    if (apply) await Route.updateOne({ _id: route._id }, { $set: { fixedFare: f.fixedFare, fareNight: f.fareNight } });
  }

  for (const name of REMOVED_FARES) {
    const filter = { originKey: origin, destinationKey: normalizePlace(name) };
    const n = await Route.countDocuments(filter);
    log.push(n ? `Eliminar tarifa: ${name}` : `Ya eliminada: ${name}`);
    if (apply && n) await Route.deleteMany(filter);
  }

  let zhCount = 0;
  for (const Model of [Service, Vehicle, SiteSettings]) {
    for (const doc of await Model.find().lean()) {
      const set = zhPatches(doc);
      const n = Object.keys(set).length;
      if (!n) continue;
      zhCount += n;
      if (apply) await Model.collection.updateOne({ _id: doc._id }, { $set: set });
    }
  }
  log.push(zhCount ? `Textos en chino añadidos: ${zhCount}` : 'Textos en chino: ya estaban');
  return log;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/updateContent.js')) {
  const apply = process.argv.includes('--apply');
  try {
    await connectDB(env.MONGODB_URI);
    const log = await updateContent({ apply });
    for (const line of log) console.log(`• ${line}`);
    console.log(apply ? '\nCambios guardados.' : '\nNada guardado todavía. Ejecuta: npm run update:content -- --apply');
  } catch (err) {
    console.error('Error:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}
