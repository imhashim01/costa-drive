import { z } from 'zod';
import { SERVICE_ICONS } from '../models/Service.js';
import { VEHICLE_CATEGORIES } from '../models/shared.js';
import { imageUrl, localized, timeString, trimmed } from './common.js';

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug no válido (minúsculas, números y guiones)').max(80);
const sortOrder = z.coerce.number().int().min(-1000).max(1000).default(0);
const nullableMoney = z.union([z.coerce.number().min(0).max(100000), z.null()]).default(null);

export const serviceSchema = z.object({
  slug,
  name: localized(120, { requireEs: true }),
  summary: localized(300).default({}),
  description: localized(5000).default({}),
  features: z.array(localized(160)).max(12).default([]),
  icon: z.enum(SERVICE_ICONS).default('car'),
  image: imageUrl,
  active: z.boolean().default(true),
  sortOrder,
});
export const serviceUpdateSchema = serviceSchema.partial().strict();

export const vehicleSchema = z.object({
  name: localized(120, { requireEs: true }),
  tagline: localized(200).default({}),
  description: localized(2000).default({}),
  features: z.array(localized(120)).max(12).default([]),
  category: z.enum(VEHICLE_CATEGORIES),
  image: imageUrl,
  passengerCapacity: z.coerce.number().int().min(1).max(16),
  luggageCapacity: z.coerce.number().int().min(0).max(30),
  active: z.boolean().default(true),
  sortOrder,
});
export const vehicleUpdateSchema = vehicleSchema.partial().strict();

export const routeSchema = z.object({
  origin: trimmed(200, 2),
  destination: trimmed(200, 2),
  vehicleCategory: z.enum([...VEHICLE_CATEGORIES, 'any']).default('any'),
  fixedFare: nullableMoney,
  fareNight: nullableMoney,
  bidirectional: z.boolean().default(true),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  sortOrder,
});
export const routeUpdateSchema = routeSchema.partial().strict();

export const pricingConfigSchema = z
  .object({
    currency: z.enum(['EUR']),
    fareMode: z.enum(['meter', 'tariffs']),
    estimatesEnabled: z.boolean(),
    baseFare: nullableMoney,
    perKm: nullableMoney,
    minimumFare: nullableMoney,
    roadFactor: z.coerce.number().min(1).max(3),
    categoryMultipliers: z.object(Object.fromEntries(VEHICLE_CATEGORIES.map((c) => [c, z.coerce.number().min(0).max(10)]))).partial(),
    extraPassengerFee: nullableMoney,
    extraPassengerFrom: z.coerce.number().int().min(1).max(16),
    childSeatFee: nullableMoney,
    nightSurchargePercent: z.union([z.coerce.number().min(0).max(100), z.null()]),
    nightStart: timeString,
    nightEnd: timeString,
    additionalFees: z
      .array(z.object({ label: trimmed(80, 1), amount: z.coerce.number().min(0).max(10000), active: z.boolean().default(true) }))
      .max(10),
    disclaimer: trimmed(500),
  })
  .partial()
  .strict();

export const testimonialSchema = z.object({
  authorName: trimmed(80, 1),
  context: trimmed(80).default(''),
  quote: trimmed(600, 5),
  rating: z.number().int().min(1).max(5).nullable().default(null),
  locale: z.string().max(5).default('es'),
  source: trimmed(80).default(''),
  verified: z.boolean().default(false),
  published: z.boolean().default(false),
  sortOrder,
});
export const testimonialUpdateSchema = testimonialSchema.partial().strict();

/** Review sent by a customer from the website ("Leave a review"). Always saved hidden. */
export const reviewSubmitSchema = z
  .object({
    authorName: trimmed(60, 2),
    rating: z.coerce.number().int().min(1, 'Elige de 1 a 5 estrellas.').max(5),
    quote: trimmed(600, 10),
    context: trimmed(80).default(''),
    bookingReference: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^((CD|TS)-\d{6}-[A-Z0-9]{5})?$/, 'Referencia no válida')
      .default(''),
    locale: z.enum(['es', 'ca', 'en', 'fr', 'de', 'ru', 'nl', 'zh']).default('es'),
    consent: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar la política de privacidad.' }) }),
    website: z.string().max(0).optional().default(''), // honeypot: real people leave it empty
  })
  .strict();

const benefit = z.object({
  icon: z.string().trim().max(40).regex(/^[a-z0-9-]+$/).default('badge-check'),
  title: localized(80),
  text: localized(240),
});

const httpUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^https:\/\/[^\s]+$/i.test(v), 'Debe empezar por https://')
  .default('');

const place = z.object({
  _id: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  id: z.string().optional(),
  name: trimmed(120, 1),
  note: localized(120).default({}),
  pickupAllowed: z.boolean().default(false),
  showOnMap: z.boolean().default(true),
  isBase: z.boolean().default(false),
  featured: z.boolean().default(false),
  image: imageUrl,
  description: localized(300).default({}),
  lat: z.union([z.coerce.number().min(-90).max(90), z.null()]).default(null),
  lng: z.union([z.coerce.number().min(-180).max(180), z.null()]).default(null),
});

export const settingsSchema = z
  .object({
    company: z
      .object({
        brandName: trimmed(60, 1),
        tagline: trimmed(60),
        yearsExperience: z.coerce.number().int().min(0).max(100).nullable(),
        legalName: trimmed(160),
        taxId: trimmed(30),
        registryInfo: trimmed(300),
        licenseInfo: trimmed(300),
        address: trimmed(300),
        logo: imageUrl,
      })
      .partial(),
    contact: z
      .object({
        phone: z.string().trim().regex(/^$|^\+\d{6,15}$/, 'Usa formato internacional sin espacios, ej. +34600000000'),
        phoneDisplay: trimmed(30),
        whatsapp: z.string().trim().regex(/^$|^\d{6,15}$/, 'Solo dígitos con prefijo de país, ej. 34600000000'),
        email: z.string().trim().max(254).refine((v) => v === '' || z.string().email().safeParse(v).success, 'Correo no válido'),
        showEmail: z.boolean(),
        openingHours: localized(160),
        available24h: z.boolean(),
      })
      .partial(),
    social: z.object({ instagram: httpUrl, facebook: httpUrl, tripadvisor: httpUrl, google: httpUrl }).partial(),
    googleReviews: z
      .object({
        rating: z.coerce.number().min(1, 'Entre 1 y 5').max(5, 'Entre 1 y 5').multipleOf(0.1, 'Un decimal como máximo').nullable(),
        count: z.coerce.number().int('Número entero').min(0).max(1_000_000).nullable(),
      })
      .partial(),
    hero: z
      .object({
        eyebrow: localized(80),
        titleStart: localized(80),
        titleHighlight: localized(80),
        titleEnd: localized(80),
        subtitle: localized(300),
        image: imageUrl,
      })
      .partial(),
    about: z.object({ text: localized(2000), image: imageUrl }).partial(),
    heroHighlights: z.array(benefit).max(6),
    benefits: z.array(benefit).max(10),
    places: z.array(place).max(40),
    booking: z
      .object({
        restrictPickupToPlaces: z.boolean(),
        minLeadMinutes: z.coerce.number().int().min(0).max(10080),
        maxAdvanceDays: z.coerce.number().int().min(1).max(730),
        maxPassengers: z.coerce.number().int().min(1).max(16),
        maxChildSeats: z.coerce.number().int().min(0).max(4),
        paymentNote: localized(160),
      })
      .partial(),
    legal: z.object({ privacyPolicyVersion: trimmed(30, 1), dpoContact: trimmed(200), legalReviewed: z.boolean() }).partial(),
    seo: z
      .object({
        siteUrl: httpUrl,
        defaultDescription: localized(300),
        areaServed: z.array(trimmed(80, 1)).max(30),
      })
      .partial(),
  })
  .partial()
  .strict();
