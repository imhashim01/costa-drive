import mongoose from 'mongoose';
import { toJSONClean } from './shared.js';

// Singleton document with tariff parameters. Every amount defaults to null:
// no price is ever shown until the business enters real figures.
const num = { type: Number, min: 0, default: null };

const pricingConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    currency: { type: String, default: 'EUR' },
    // meter: price set by the official taximeter in the car (client's current rule).
    // tariffs: use fixed routes / estimates configured below.
    fareMode: { type: String, enum: ['meter', 'tariffs'], default: 'meter' },
    estimatesEnabled: { type: Boolean, default: false },
    baseFare: num,
    perKm: num,
    minimumFare: num,
    // Straight-line distance × roadFactor ≈ driving distance (estimate only).
    roadFactor: { type: Number, min: 1, max: 3, default: 1.3 },
    categoryMultipliers: {
      standard: { type: Number, min: 0, default: 1 },
      large: { type: Number, min: 0, default: 1 },
      premium: { type: Number, min: 0, default: 1 },
      adapted: { type: Number, min: 0, default: 1 },
    },
    extraPassengerFee: num,
    extraPassengerFrom: { type: Number, min: 1, max: 16, default: 5 },
    childSeatFee: num,
    nightSurchargePercent: { type: Number, min: 0, max: 100, default: null },
    nightStart: { type: String, default: '21:00' },
    nightEnd: { type: String, default: '06:00' },
    additionalFees: [
      {
        _id: false,
        label: { type: String, maxlength: 80 },
        amount: { type: Number, min: 0 },
        active: { type: Boolean, default: true },
      },
    ],
    disclaimer: { type: String, maxlength: 500, default: '' },
  },
  { timestamps: true, toJSON: toJSONClean },
);

pricingConfigSchema.statics.getSingleton = async function getSingleton() {
  return (await this.findOne({ key: 'default' })) || this.create({ key: 'default' });
};

export const PricingConfig = mongoose.model('PricingConfig', pricingConfigSchema);
