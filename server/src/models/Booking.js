import mongoose from 'mongoose';
import { toJSONClean } from './shared.js';

export const BOOKING_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];
export const TRIP_TYPES = ['one_way', 'return'];

const pricingSnapshotSchema = new mongoose.Schema(
  {
    // fixed: route price set by the business · estimate: calculated from tariffs · quote: price on request
    // meter: official taximeter fare (no price shown in advance)
    type: { type: String, enum: ['meter', 'fixed', 'estimate', 'quote'], required: true },
    amount: { type: Number, default: null },
    currency: { type: String, default: 'EUR' },
    breakdown: [{ _id: false, label: String, amount: Number }],
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', default: null },
    distanceKm: { type: Number, default: null },
    note: { type: String, default: '' },
    computedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const statusEventSchema = new mongoose.Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    note: { type: String, maxlength: 500, default: '' },
  },
  { _id: false },
);

const notificationSchema = new mongoose.Schema(
  {
    // sent | failed | not_configured | disabled
    admin: { type: String, default: 'not_configured' },
    customer: { type: String, default: 'not_configured' },
    lastError: { type: String, default: '' },
  },
  { _id: false },
);

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, uppercase: true, trim: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending', index: true },

    customer: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      // Optional: bookings sent through WhatsApp already carry the customer's number.
      email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
      phoneCountryCode: { type: String, trim: true, maxlength: 6, default: '' },
      phone: { type: String, trim: true, maxlength: 20, default: '' },
    },

    pickup: { type: String, required: true, trim: true, maxlength: 200 },
    destination: { type: String, required: true, trim: true, maxlength: 200 },
    // Local wall-clock values as entered (business timezone) …
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:mm
    // … and the equivalent instant, used for sorting/filtering.
    pickupAt: { type: Date, required: true, index: true },

    passengers: { type: Number, required: true, min: 1, max: 16 },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleCategory: { type: String, default: '' },
    vehicleName: { type: String, default: '' }, // denormalised for history/export
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', default: null },
    serviceName: { type: String, default: '' },
    tripType: { type: String, enum: TRIP_TYPES, default: 'one_way' },

    returnTrip: {
      date: { type: String, default: '' },
      time: { type: String, default: '' },
      pickupAt: { type: Date, default: null },
    },

    flightNumber: { type: String, trim: true, maxlength: 12, default: '' },
    childSeats: { type: Number, min: 0, max: 4, default: 0 },
    luggage: { type: String, trim: true, maxlength: 200, default: '' },
    specialRequests: { type: String, trim: true, maxlength: 1000, default: '' },

    // Estimate/quote calculated on the server at submission time (never changed by later tariff edits).
    pricing: { type: pricingSnapshotSchema, required: true },
    // How the customer wants to pay: by taximeter (default) or a closed price agreed before the trip.
    fareAgreement: { type: String, enum: ['meter', 'fixed'], default: 'meter' },
    // Final price agreed with the customer, set by an administrator.
    confirmedFare: { type: Number, min: 0, default: null },

    adminNotes: { type: String, maxlength: 2000, default: '' },
    statusHistory: { type: [statusEventSchema], default: [] },
    confirmedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },

    notifications: { type: notificationSchema, default: () => ({}) },
    locale: { type: String, default: 'es' },
    privacyAcceptedAt: { type: Date, required: true },
    privacyPolicyVersion: { type: String, default: '' },
    // Client-generated key that makes a double submission return the same booking.
    idempotencyKey: { type: String, default: undefined, select: false },
    // Random secret returned once to the browser that created the booking, so the
    // confirmation page can be reloaded without exposing the booking to anyone else.
    accessToken: { type: String, select: false },
    source: { type: String, enum: ['web', 'whatsapp', 'admin'], default: 'web' },
  },
  { timestamps: true, toJSON: toJSONClean },
);

bookingSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
bookingSchema.index({ status: 1, pickupAt: 1 });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ 'customer.email': 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
