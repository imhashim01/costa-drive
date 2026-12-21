import mongoose from 'mongoose';
import { localizedString, toJSONClean } from './shared.js';

export const SERVICE_ICONS = ['plane', 'train-front', 'car', 'moon', 'mountain', 'users', 'map-pin', 'briefcase', 'clock'];

const serviceSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
    name: { type: localizedString({ required: true, maxlength: 120 }), required: true },
    summary: { type: localizedString({ maxlength: 300 }), default: () => ({}) },
    description: { type: localizedString({ maxlength: 5000 }), default: () => ({}) },
    features: { type: [localizedString({ maxlength: 160 })], default: [] },
    icon: { type: String, enum: SERVICE_ICONS, default: 'car' },
    image: { type: String, default: '' }, // /api/media/<id> or /images/…
    active: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJSONClean },
);

serviceSchema.index({ active: 1, sortOrder: 1 });

export const Service = mongoose.model('Service', serviceSchema);
