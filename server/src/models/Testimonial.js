import mongoose from 'mongoose';
import { toJSONClean } from './shared.js';

// Reviews are only shown when `published` is true. Customers send them from the website
// (origin "customer"); they stay hidden until the business approves them in the admin.
// Demonstration entries (isDemo) are never shown publicly or counted in the star rating.
const testimonialSchema = new mongoose.Schema(
  {
    authorName: { type: String, required: true, trim: true, maxlength: 80 },
    context: { type: String, trim: true, maxlength: 80, default: '' }, // e.g. "Traslado al aeropuerto"
    quote: { type: String, required: true, trim: true, maxlength: 600 },
    rating: { type: Number, min: 1, max: 5, default: null }, // 1–5 stars
    origin: { type: String, enum: ['admin', 'customer'], default: 'admin' },
    bookingReference: { type: String, trim: true, uppercase: true, maxlength: 20, default: '' },
    locale: { type: String, default: 'es' },
    source: { type: String, trim: true, maxlength: 80, default: '' }, // e.g. Google, email
    verified: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    published: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: toJSONClean },
);

testimonialSchema.index({ published: 1, isDemo: 1 });

/** Average stars and number of approved, real reviews (demo entries never count). */
export async function reviewStats() {
  const [r] = await Testimonial.aggregate([
    { $match: { published: true, isDemo: { $ne: true }, rating: { $gte: 1 } } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return r ? { average: Math.round(r.average * 10) / 10, count: r.count } : { average: null, count: 0 };
}

export const Testimonial = mongoose.model('Testimonial', testimonialSchema);
