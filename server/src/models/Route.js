import mongoose from 'mongoose';
import { toJSONClean, VEHICLE_CATEGORIES } from './shared.js';

// A route-specific price. `fixedFare: null` means "price on request" (shown as such, never invented).
const routeSchema = new mongoose.Schema(
  {
    origin: { type: String, required: true, trim: true, maxlength: 200 },
    destination: { type: String, required: true, trim: true, maxlength: 200 },
    // Normalised keys used for matching user input (accent/case-insensitive).
    originKey: { type: String, index: true },
    destinationKey: { type: String, index: true },
    vehicleCategory: { type: String, enum: [...VEHICLE_CATEGORIES, 'any'], default: 'any' },
    fixedFare: { type: Number, min: 0, default: null }, // weekdays 08:00–20:00
    fareNight: { type: Number, min: 0, default: null }, // nights 20:00–08:00, weekends and holidays
    bidirectional: { type: Boolean, default: true },
    featured: { type: Boolean, default: false }, // shown in "Rutas frecuentes"
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJSONClean },
);

export function normalizePlace(s = '') {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`´]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

routeSchema.pre('validate', function setKeys(next) {
  this.originKey = normalizePlace(this.origin);
  this.destinationKey = normalizePlace(this.destination);
  next();
});

export const Route = mongoose.model('Route', routeSchema);
