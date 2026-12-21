import { Booking } from '../models/Booking.js';
import { createBooking, publicBookingView, updateBooking } from '../services/bookingService.js';
import { quoteFare } from '../services/pricingService.js';
import { Vehicle } from '../models/Vehicle.js';
import { toCsv } from '../utils/csv.js';
import { notFound } from '../utils/errors.js';
import { escapeRegex } from '../validators/common.js';
import { env } from '../config/env.js';
import { zonedToUtc, addDays } from '../utils/time.js';

// ---------- Public ----------

export async function create(req, res) {
  const { booking, replayed } = await createBooking(req.body);
  res.status(replayed ? 200 : 201).json({ booking: publicBookingView(booking), accessToken: booking.accessToken, replayed });
}

export async function quote(req, res) {
  const vehicle = req.body.vehicleId ? await Vehicle.findOne({ _id: req.body.vehicleId, active: true }).lean() : null;
  const pricing = await quoteFare({ ...req.body, category: vehicle?.category || 'standard' });
  res.json({ pricing: { type: pricing.type, amount: pricing.amount, currency: pricing.currency, breakdown: pricing.breakdown, note: pricing.note } });
}

/**
 * Public lookup needs the reference AND either the private access token returned at creation
 * or the email used for the booking. Same 404 for every mismatch.
 */
export async function lookup(req, res) {
  const { token, email } = req.validQuery;
  const filter = { reference: req.validParams.reference };
  if (token) filter.accessToken = token;
  else filter['customer.email'] = email;
  const booking = await Booking.findOne(filter);
  if (!booking) throw notFound('No encontramos ninguna reserva con esos datos.');
  res.json({ booking: publicBookingView(booking) });
}

// ---------- Admin ----------

function buildFilter(q) {
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.from || q.to) {
    const tz = env.BUSINESS_TIMEZONE;
    const field = q.dateField === 'created' ? 'createdAt' : 'pickupAt';
    filter[field] = {};
    if (q.from) filter[field].$gte = zonedToUtc(q.from, '00:00', tz);
    if (q.to) filter[field].$lt = zonedToUtc(addDays(q.to, 1), '00:00', tz);
  }
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    filter.$or = [
      { reference: rx },
      { 'customer.name': rx },
      { 'customer.email': rx },
      { 'customer.phone': rx },
      { pickup: rx },
      { destination: rx },
      { flightNumber: rx },
    ];
  }
  return filter;
}

const sortSpec = (s) => (s.startsWith('-') ? { [s.slice(1)]: -1, _id: -1 } : { [s]: 1, _id: 1 });

export async function list(req, res) {
  const q = req.validQuery;
  const filter = buildFilter(q);
  const [items, total] = await Promise.all([
    Booking.find(filter).sort(sortSpec(q.sort)).skip((q.page - 1) * q.limit).limit(q.limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ items, total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total / q.limit)) });
}

export async function getOne(req, res) {
  const booking = await Booking.findById(req.validParams.id).populate('statusHistory.by', 'name email');
  if (!booking) throw notFound('Reserva no encontrada.');
  res.json({ booking });
}

export async function update(req, res) {
  const booking = await Booking.findById(req.validParams.id);
  if (!booking) throw notFound('Reserva no encontrada.');
  await updateBooking(booking, req.body, req.admin._id);
  res.json({ booking });
}

export async function remove(req, res) {
  const r = await Booking.deleteOne({ _id: req.validParams.id });
  if (!r.deletedCount) throw notFound('Reserva no encontrada.');
  res.status(204).end();
}

const STATUS_ES = { pending: 'Pendiente', confirmed: 'Confirmada', rejected: 'Rechazada', cancelled: 'Cancelada', completed: 'Completada' };
const PRICE_ES = { meter: 'Taxímetro', fixed: 'Precio de ruta', estimate: 'Estimación', quote: 'A presupuestar' };

export async function exportCsv(req, res) {
  const q = req.validQuery;
  const rows = await Booking.find(buildFilter(q)).sort(sortSpec(q.sort)).limit(10000).lean();
  const csv = toCsv(
    ['Referencia', 'Estado', 'Canal', 'Creada', 'Cliente', 'Email', 'Teléfono', 'Origen', 'Destino', 'Fecha', 'Hora', 'Pasajeros', 'Vehículo', 'Tipo', 'Vuelta fecha', 'Vuelta hora', 'Vuelo', 'Sillas', 'Equipaje', 'Peticiones', 'Tipo de precio', 'Precio estimado', 'Precio confirmado', 'Notas internas'],
    rows.map((b) => [
      b.reference,
      STATUS_ES[b.status],
      b.source === 'whatsapp' ? 'WhatsApp' : 'Web',
      b.createdAt,
      b.customer.name,
      b.customer.email,
      b.customer.phone ? `${b.customer.phoneCountryCode} ${b.customer.phone}` : '',
      b.pickup,
      b.destination,
      b.date,
      b.time,
      b.passengers,
      b.vehicleName,
      b.tripType === 'return' ? 'Ida y vuelta' : 'Solo ida',
      b.returnTrip?.date,
      b.returnTrip?.time,
      b.flightNumber,
      b.childSeats,
      b.luggage,
      b.specialRequests,
      PRICE_ES[b.pricing?.type],
      b.pricing?.amount,
      b.confirmedFare,
      b.adminNotes,
    ]),
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="reservas-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(csv);
}
