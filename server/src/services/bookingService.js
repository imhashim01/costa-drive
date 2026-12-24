import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { normalizePlace } from '../models/Route.js';
import { Service } from '../models/Service.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Vehicle } from '../models/Vehicle.js';
import { conflict, validationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { addDays, todayInZone, zonedToUtc } from '../utils/time.js';
import { sendBookingNotifications } from './emailService.js';
import { quoteFare } from './pricingService.js';
import { generateReference } from './referenceService.js';

const fail = (field, message) => validationError([{ field, message }]);

/** Business-rule checks shared by public creation and admin edits. Returns derived values. */
export async function checkJourney(d, settings, { enforceLeadTime = true, enforcePickupRestriction = true, allowInactiveVehicle = false } = {}) {
  const tz = env.BUSINESS_TIMEZONE;
  const rules = settings.booking || {};
  const pickupAt = zonedToUtc(d.date, d.time, tz);

  if (enforceLeadTime) {
    const minAt = Date.now() + (rules.minLeadMinutes ?? 60) * 60_000;
    if (pickupAt.getTime() < minAt) {
      throw fail('time', rules.minLeadMinutes ? `La recogida debe ser con al menos ${rules.minLeadMinutes} minutos de antelación. Para servicios inmediatos, llámanos.` : 'La fecha y hora deben ser futuras.');
    }
    const maxDate = addDays(todayInZone(tz), rules.maxAdvanceDays ?? 365);
    if (d.date > maxDate) throw fail('date', `Solo aceptamos reservas hasta ${rules.maxAdvanceDays ?? 365} días vista.`);
  }

  let returnPickupAt = null;
  if (d.tripType === 'return') {
    if (!d.returnDate || !d.returnTime) throw fail('returnDate', 'Indica la fecha y hora de vuelta.');
    returnPickupAt = zonedToUtc(d.returnDate, d.returnTime, tz);
    if (returnPickupAt <= pickupAt) throw fail('returnTime', 'La vuelta debe ser posterior a la ida.');
  }

  const maxPassengers = rules.maxPassengers ?? 8;
  if (d.passengers > maxPassengers) throw fail('passengers', `Para más de ${maxPassengers} pasajeros, contáctanos directamente.`);
  if (d.childSeats > (rules.maxChildSeats ?? 3)) throw fail('childSeats', `Máximo ${rules.maxChildSeats ?? 3} sillas infantiles.`);

  if (enforcePickupRestriction && rules.restrictPickupToPlaces) {
    const allowed = (settings.places || []).filter((p) => p.pickupAllowed);
    if (allowed.length && !allowed.some((p) => normalizePlace(p.name) === normalizePlace(d.pickup))) {
      throw fail('pickup', `Actualmente solo recogemos en: ${allowed.map((p) => p.name).join(', ')}.`);
    }
  }

  let vehicle = null;
  if (d.vehicleId) {
    vehicle = await Vehicle.findOne(allowInactiveVehicle ? { _id: d.vehicleId } : { _id: d.vehicleId, active: true });
    if (!vehicle) throw fail('vehicleId', 'El vehículo seleccionado no está disponible.');
    if (d.passengers > vehicle.passengerCapacity) {
      throw fail('passengers', `Este vehículo admite hasta ${vehicle.passengerCapacity} pasajeros.`);
    }
  }

  let service = null;
  if (d.serviceSlug) service = await Service.findOne({ slug: d.serviceSlug, active: true });

  return { pickupAt, returnPickupAt, vehicle, service };
}

export async function createBooking(input) {
  if (input.idempotencyKey) {
    const existing = await Booking.findOne({ idempotencyKey: input.idempotencyKey }).select('+accessToken');
    if (existing) return { booking: existing, replayed: true };
  }

  const settings = await SiteSettings.getSingleton();
  // Without a phone we can only reach the customer through the WhatsApp chat they open.
  const whatsappEnabled = Boolean(settings.contact?.whatsapp);
  if (!input.phone && !(input.channel === 'whatsapp' && whatsappEnabled)) {
    throw fail('phone', 'Indica un teléfono de contacto.');
  }
  const { pickupAt, returnPickupAt, vehicle, service } = await checkJourney(input, settings);

  const pricing = await quoteFare({
    pickup: input.pickup,
    destination: input.destination,
    passengers: input.passengers,
    category: vehicle?.category || 'standard',
    tripType: input.tripType,
    childSeats: input.childSeats,
    time: input.time,
  });

  const doc = {
    status: 'pending',
    customer: { name: input.name, email: input.email || '', phoneCountryCode: input.phone ? input.phoneCountryCode : '', phone: input.phone || '' },
    pickup: input.pickup,
    destination: input.destination,
    date: input.date,
    time: input.time,
    pickupAt,
    passengers: input.passengers,
    vehicle: vehicle?._id ?? null,
    vehicleCategory: vehicle?.category ?? '',
    vehicleName: vehicle?.name?.es ?? '',
    service: service?._id ?? null,
    serviceName: service?.name?.es ?? '',
    tripType: input.tripType,
    returnTrip: input.tripType === 'return' ? { date: input.returnDate, time: input.returnTime, pickupAt: returnPickupAt } : { date: '', time: '', pickupAt: null },
    flightNumber: input.flightNumber,
    childSeats: input.childSeats,
    luggage: input.luggage,
    specialRequests: input.specialRequests,
    fareAgreement: input.fareAgreement || 'meter',
    pricing,
    statusHistory: [{ status: 'pending', note: input.channel === 'whatsapp' ? 'Solicitud web enviada también por WhatsApp' : 'Solicitud recibida desde la web' }],
    source: input.channel === 'whatsapp' ? 'whatsapp' : 'web',
    locale: input.locale,
    privacyAcceptedAt: new Date(),
    privacyPolicyVersion: settings.legal?.privacyPolicyVersion || '',
    idempotencyKey: input.idempotencyKey,
    accessToken: randomBytes(18).toString('base64url'),
  };

  let booking;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      booking = await Booking.create({ ...doc, reference: generateReference() });
      break;
    } catch (err) {
      if (err?.code === 11000 && err.keyPattern?.idempotencyKey) {
        const existing = await Booking.findOne({ idempotencyKey: input.idempotencyKey }).select('+accessToken');
        if (existing) return { booking: existing, replayed: true };
      }
      if (err?.code === 11000 && err.keyPattern?.reference) continue; // extremely unlikely collision: retry
      throw err;
    }
  }
  if (!booking) throw conflict('No se pudo generar una referencia única. Inténtalo de nuevo.');
  logger.info('Booking created', { reference: booking.reference });

  // The booking is saved. Notifications are attempted and their real outcome recorded.
  try {
    const n = await sendBookingNotifications(booking, settings);
    booking.notifications = n;
    await Booking.updateOne({ _id: booking._id }, { $set: { notifications: n } });
  } catch (err) {
    logger.error('Notification step failed', { reference: booking.reference, err: err.message });
  }
  return { booking, replayed: false };
}

const STATUS_TIMESTAMP = { confirmed: 'confirmedAt', rejected: 'rejectedAt', cancelled: 'cancelledAt', completed: 'completedAt' };

export function applyStatusChange(booking, status, adminId, note = '') {
  if (!status || status === booking.status) return;
  if (status === 'completed' && booking.status !== 'confirmed') {
    throw fail('status', 'Solo se puede completar una reserva confirmada.');
  }
  booking.status = status;
  if (STATUS_TIMESTAMP[status]) booking[STATUS_TIMESTAMP[status]] = new Date();
  booking.statusHistory.push({ status, by: adminId, note });
}

/** Admin update: merges editable fields, re-validates the journey, records status history. Price snapshot is preserved. */
export async function updateBooking(booking, patch, adminId) {
  const settings = await SiteSettings.getSingleton();
  const merged = {
    pickup: patch.pickup ?? booking.pickup,
    destination: patch.destination ?? booking.destination,
    date: patch.date ?? booking.date,
    time: patch.time ?? booking.time,
    passengers: patch.passengers ?? booking.passengers,
    childSeats: patch.childSeats ?? booking.childSeats,
    tripType: patch.tripType ?? booking.tripType,
    returnDate: patch.returnDate ?? booking.returnTrip?.date,
    returnTime: patch.returnTime ?? booking.returnTrip?.time,
    vehicleId: patch.vehicleId !== undefined ? patch.vehicleId : booking.vehicle?.toString(),
  };
  if (merged.pickup.toLowerCase() === merged.destination.toLowerCase()) throw fail('destination', 'El destino debe ser distinto del origen');

  const journeyChanged = ['pickup', 'destination', 'date', 'time', 'passengers', 'childSeats', 'tripType', 'returnDate', 'returnTime', 'vehicleId'].some((k) => patch[k] !== undefined);
  if (journeyChanged) {
    // Admins may record past or off-zone journeys (e.g. phone bookings), so lead-time and pickup restrictions are relaxed.
    const { pickupAt, returnPickupAt, vehicle } = await checkJourney(merged, settings, { enforceLeadTime: false, enforcePickupRestriction: false, allowInactiveVehicle: true });
    Object.assign(booking, {
      pickup: merged.pickup,
      destination: merged.destination,
      date: merged.date,
      time: merged.time,
      pickupAt,
      passengers: merged.passengers,
      childSeats: merged.childSeats,
      tripType: merged.tripType,
      returnTrip: merged.tripType === 'return' ? { date: merged.returnDate, time: merged.returnTime, pickupAt: returnPickupAt } : { date: '', time: '', pickupAt: null },
    });
    if (patch.vehicleId !== undefined) {
      booking.vehicle = vehicle?._id ?? null;
      booking.vehicleCategory = vehicle?.category ?? '';
      booking.vehicleName = vehicle?.name?.es ?? '';
    }
  }

  if (patch.name !== undefined) booking.customer.name = patch.name;
  if (patch.email !== undefined) booking.customer.email = patch.email;
  if (patch.phoneCountryCode !== undefined) booking.customer.phoneCountryCode = patch.phoneCountryCode;
  if (patch.phone !== undefined) booking.customer.phone = patch.phone;
  for (const k of ['flightNumber', 'luggage', 'specialRequests', 'adminNotes', 'confirmedFare']) if (patch[k] !== undefined) booking[k] = patch[k];

  applyStatusChange(booking, patch.status, adminId, patch.statusNote);
  await booking.save();
  return booking;
}

/** Fields safe to show on the public confirmation page (no phone, no admin data). */
export function publicBookingView(b) {
  return {
    reference: b.reference,
    status: b.status,
    customerName: b.customer.name.split(' ')[0],
    email: b.customer.email,
    pickup: b.pickup,
    destination: b.destination,
    date: b.date,
    time: b.time,
    passengers: b.passengers,
    tripType: b.tripType,
    returnTrip: b.tripType === 'return' ? { date: b.returnTrip.date, time: b.returnTrip.time } : null,
    vehicleName: b.vehicleName,
    serviceName: b.serviceName,
    flightNumber: b.flightNumber,
    childSeats: b.childSeats,
    pricing: { type: b.pricing.type, amount: b.pricing.amount, currency: b.pricing.currency, note: b.pricing.note },
    luggage: b.luggage,
    specialRequests: b.specialRequests,
    fareAgreement: b.fareAgreement || 'meter',
    confirmedFare: b.status === 'confirmed' || b.status === 'completed' ? b.confirmedFare : null,
    emailSent: b.notifications?.customer === 'sent',
    createdAt: b.createdAt,
  };
}
