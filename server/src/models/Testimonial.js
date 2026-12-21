import mongoose from 'mongoose';
import { toJSONClean } from './shared.js';

// Testimonials are only shown when `published` is true. Demonstration entries
// carry isDemo=true and the site labels them clearly; they must never be
// presented as genuine customer reviews.
const testimonialSchema = new mongoose.Schema(
  {
    authorName: { type: String, required: true, trim: true, maxlength: 80 },
    context: { type: String, trim: true, maxlength: 80, default: '' }, // e.g. "Traslado al aeropuerto"
    quote: { type: String, required: true, trim: true, maxlength: 600 },
    locale: { type: String, default: 'es' },
    source: { type: String, trim: true, maxlength: 80, default: '' }, // e.g. Google, email
    verified: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    published: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: toJSONClean },
);

export const Testimonial = mongoose.model('Testimonial', testimonialSchema);
