import mongoose from 'mongoose';
import { localizedString, toJSONClean, VEHICLE_CATEGORIES } from './shared.js';

const vehicleSchema = new mongoose.Schema(
  {
    name: { type: localizedString({ required: true, maxlength: 120 }), required: true },
    tagline: { type: localizedString({ maxlength: 200 }), default: () => ({}) },
    description: { type: localizedString({ maxlength: 2000 }), default: () => ({}) },
    features: { type: [localizedString({ maxlength: 120 })], default: [] },
    category: { type: String, enum: VEHICLE_CATEGORIES, required: true, index: true },
    image: { type: String, default: '' },
    passengerCapacity: { type: Number, required: true, min: 1, max: 16 },
    luggageCapacity: { type: Number, required: true, min: 0, max: 30 },
    active: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJSONClean },
);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
