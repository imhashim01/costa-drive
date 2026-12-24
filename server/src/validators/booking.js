import { z } from 'zod';
import { BOOKING_STATUSES, TRIP_TYPES } from '../models/Booking.js';
import { LOCALES } from '../models/shared.js';
import { dateString, objectId, optionalText, pagination, timeString, trimmed } from './common.js';

const phoneCountryCode = z.string().trim().regex(/^\+\d{1,4}$/, 'Prefijo no válido (ej. +34)');
const phone = z
  .string()
  .trim()
  .regex(/^[0-9 ()-]{6,20}$/, 'Teléfono no válido')
  .refine((v) => {
    const digits = v.replace(/\D/g, '').length;
    return digits >= 6 && digits <= 15;
  }, 'Teléfono no válido');
const flightNumber = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^$|^[A-Z0-9]{2,3}\s?\d{1,5}[A-Z]?$/, 'Número de vuelo no válido (ej. VY1234)')
  .optional()
  .default('');

const journeyFields = {
  pickup: trimmed(200, 2),
  destination: trimmed(200, 2),
  date: dateString,
  time: timeString,
  passengers: z.coerce.number().int().min(1, 'Mínimo 1 pasajero').max(16, 'Máximo 16 pasajeros'),
  vehicleId: objectId.optional().or(z.literal('')).transform((v) => v || undefined),
  serviceSlug: z.string().trim().max(80).optional().or(z.literal('')).transform((v) => v || undefined),
  tripType: z.enum(TRIP_TYPES).default('one_way'),
  returnDate: dateString.optional().or(z.literal('')).transform((v) => v || undefined),
  returnTime: timeString.optional().or(z.literal('')).transform((v) => v || undefined),
  flightNumber,
  childSeats: z.coerce.number().int().min(0).max(4).default(0),
  luggage: optionalText(200),
  specialRequests: optionalText(1000),
};

const returnRefinement = (d, ctx) => {
  if (d.tripType === 'return') {
    if (!d.returnDate) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Indica la fecha de vuelta' });
    if (!d.returnTime) ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'Indica la hora de vuelta' });
  }
  if (d.pickup && d.destination && d.pickup.toLowerCase() === d.destination.toLowerCase()) {
    ctx.addIssue({ code: 'custom', path: ['destination'], message: 'El destino debe ser distinto del origen' });
  }
};

export const createBookingSchema = z
  .object({
    name: trimmed(120, 2),
    // Contact fields are optional: WhatsApp bookings already include the customer's number.
    // The service requires a phone when WhatsApp booking is not configured.
    email: z.string().trim().toLowerCase().max(254).refine((v) => v === '' || z.string().email().safeParse(v).success, 'Correo electrónico no válido').optional().default(''),
    phoneCountryCode: phoneCountryCode.optional().or(z.literal('')).default('+34'),
    phone: phone.optional().or(z.literal('')).default(''),
    channel: z.enum(['web', 'whatsapp']).default('web'),
    // 'fixed' = the customer wants a closed price agreed before the trip.
    fareAgreement: z.enum(['meter', 'fixed']).default('meter'),
    ...journeyFields,
    privacyAccepted: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar la política de privacidad' }) }),
    locale: z.enum(LOCALES).default('es'),
    // Honeypot: real users never see or fill this field.
    website: z.string().max(0, 'Solicitud rechazada').optional().default(''),
    idempotencyKey: z.string().uuid().optional(),
  })
  .superRefine(returnRefinement);

export const quoteSchema = z.object({
  pickup: trimmed(200, 2),
  destination: trimmed(200, 2),
  date: dateString.optional(),
  time: timeString.optional(),
  passengers: z.coerce.number().int().min(1).max(16).default(1),
  vehicleId: objectId.optional().or(z.literal('')).transform((v) => v || undefined),
  tripType: z.enum(TRIP_TYPES).default('one_way'),
  childSeats: z.coerce.number().int().min(0).max(4).default(0),
});

export const updateBookingSchema = z
  .object({
    name: trimmed(120, 2),
    email: z.string().trim().toLowerCase().max(254).refine((v) => v === '' || z.string().email().safeParse(v).success, 'Correo electrónico no válido'),
    phoneCountryCode: phoneCountryCode.or(z.literal('')),
    phone: phone.or(z.literal('')),
    ...journeyFields,
    status: z.enum(BOOKING_STATUSES),
    statusNote: optionalText(500),
    adminNotes: trimmed(2000),
    confirmedFare: z.union([z.coerce.number().min(0).max(100000), z.null()]),
    vehicleId: z.union([objectId, z.literal(''), z.null()]).transform((v) => v || null),
  })
  .partial()
  .strict()
  .superRefine((d, ctx) => {
    if (d.tripType === 'return' || d.returnDate || d.returnTime) {
      // Full consistency is re-checked in the service after merging with the stored booking.
    }
    if (d.pickup && d.destination && d.pickup.toLowerCase() === d.destination.toLowerCase()) {
      ctx.addIssue({ code: 'custom', path: ['destination'], message: 'El destino debe ser distinto del origen' });
    }
  });

export const listBookingsQuery = z.object({
  ...pagination,
  q: z.string().trim().max(100).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
  from: dateString.optional(),
  to: dateString.optional(),
  dateField: z.enum(['pickup', 'created']).default('pickup'),
  sort: z.enum(['pickupAt', '-pickupAt', 'createdAt', '-createdAt']).default('-createdAt'),
});

export const referenceParams = z.object({ reference: z.string().trim().toUpperCase().regex(/^(CD|TS)-\d{6}-[A-Z0-9]{5}$/, 'Referencia no válida') });
export const lookupQuery = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254).optional(),
    token: z.string().trim().regex(/^[A-Za-z0-9_-]{20,40}$/).optional(),
  })
  .refine((q) => q.email || q.token, 'Falta el email o el código de acceso');
