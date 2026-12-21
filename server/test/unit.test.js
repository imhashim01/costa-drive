import './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateFare, haversineKm, isNightTime } from '../src/services/pricingService.js';
import { generateReference } from '../src/services/referenceService.js';
import { detectImageType } from '../src/services/mediaService.js';
import { csvCell, toCsv } from '../src/utils/csv.js';
import { addDays, isValidDateString, zonedToUtc } from '../src/utils/time.js';
import { createBookingSchema, referenceParams } from '../src/validators/booking.js';
import { normalizePlace } from '../src/models/Route.js';
import { __templates, esc } from '../src/services/emailService.js';
import { passwordProblems } from '../src/utils/password.js';
import { validBooking } from './helpers.js';

const places = [
  { name: 'Empuriabrava', lat: 42.2475, lng: 3.1205 },
  { name: 'Aeropuerto de Girona-Costa Brava', lat: 41.9009, lng: 2.7606 },
  { name: 'Roses', lat: 42.262, lng: 3.176 },
];
const route = (o) => ({ _id: 'r1', origin: 'Empuriabrava', destination: 'Roses', originKey: 'empuriabrava', destinationKey: 'roses', vehicleCategory: 'any', fixedFare: 30, bidirectional: true, active: true, ...o });
const baseConfig = { currency: 'EUR', fareMode: 'tariffs', estimatesEnabled: true, baseFare: 4, perKm: 1.2, minimumFare: 10, roadFactor: 1.3, categoryMultipliers: { standard: 1, large: 1.5 }, extraPassengerFee: null, extraPassengerFrom: 5, childSeatFee: null, nightSurchargePercent: null, nightStart: '21:00', nightEnd: '06:00', additionalFees: [] };

test('pricing: meter mode (default) never shows a price', () => {
  const r = calculateFare({ pickup: 'Empuriabrava', destination: 'Roses' }, { config: { ...baseConfig, fareMode: undefined }, routes: [route()], places });
  assert.equal(r.type, 'meter');
  assert.equal(r.amount, null);
});

test('pricing: no configuration → quote ("Solicita presupuesto"), never an invented price', () => {
  const r = calculateFare({ pickup: 'Empuriabrava', destination: 'Roses' }, { config: { ...baseConfig, estimatesEnabled: false }, routes: [], places });
  assert.equal(r.type, 'quote');
  assert.equal(r.amount, null);
});

test('pricing: fixed route matches in both directions, case/accents ignored', () => {
  const r1 = calculateFare({ pickup: 'empuriabrava', destination: 'ROSES' }, { config: baseConfig, routes: [route()], places });
  const r2 = calculateFare({ pickup: 'Roses', destination: 'Empuriabrava' }, { config: baseConfig, routes: [route()], places });
  assert.equal(r1.type, 'fixed');
  assert.equal(r1.amount, 30);
  assert.equal(r2.amount, 30);
});

test('pricing: route with null fare is "price on request"', () => {
  const r = calculateFare({ pickup: 'Empuriabrava', destination: 'Roses' }, { config: baseConfig, routes: [route({ fixedFare: null })], places });
  assert.equal(r.type, 'quote');
});

test('pricing: category-specific route beats generic one; return doubles; extras added', () => {
  const routes = [route(), route({ _id: 'r2', vehicleCategory: 'large', fixedFare: 45 })];
  const r = calculateFare({ pickup: 'Empuriabrava', destination: 'Roses', category: 'large', tripType: 'return', childSeats: 1 }, { config: { ...baseConfig, childSeatFee: 5 }, routes, places });
  assert.equal(r.amount, 45 * 2 + 5 * 2);
});

test('pricing: estimate uses distance, multiplier and minimum fare; flagged as estimate', () => {
  const r = calculateFare({ pickup: 'Empuriabrava', destination: 'Aeropuerto de Girona-Costa Brava', category: 'large' }, { config: baseConfig, routes: [], places });
  assert.equal(r.type, 'estimate');
  const km = haversineKm(places[0], places[1]) * 1.3;
  assert.equal(r.amount, Math.round((4 + 1.2 * km) * 1.5));
  const short = calculateFare({ pickup: 'Empuriabrava', destination: 'Roses' }, { config: { ...baseConfig, minimumFare: 20 }, routes: [], places });
  assert.equal(short.amount, 20, 'minimum fare applies');
});

test('pricing: unknown destination with estimates enabled → quote', () => {
  const r = calculateFare({ pickup: 'Empuriabrava', destination: 'Somewhere else' }, { config: baseConfig, routes: [], places });
  assert.equal(r.type, 'quote');
});

test('night window spans midnight', () => {
  assert.equal(isNightTime('23:00', '21:00', '06:00'), true);
  assert.equal(isNightTime('05:59', '21:00', '06:00'), true);
  assert.equal(isNightTime('12:00', '21:00', '06:00'), false);
});

test('time: Madrid local → UTC handles summer and winter offsets', () => {
  assert.equal(zonedToUtc('2027-07-15', '10:00', 'Europe/Madrid').toISOString(), '2027-07-15T08:00:00.000Z');
  assert.equal(zonedToUtc('2027-01-15', '10:00', 'Europe/Madrid').toISOString(), '2027-01-15T09:00:00.000Z');
  assert.equal(addDays('2027-12-31', 1), '2028-01-01');
  assert.equal(isValidDateString('2027-02-30'), false);
});

test('reference format and uniqueness', () => {
  const set = new Set(Array.from({ length: 2000 }, () => generateReference()));
  assert.ok(set.size > 1990);
  for (const r of set) assert.ok(referenceParams.safeParse({ reference: r }).success, r);
});

test('csv: escapes quotes/commas and neutralises formula injection', () => {
  assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.ok(toCsv(['A'], [['é']]).startsWith('\uFEFF'));
});

test('images: content sniffing rejects disguised files', () => {
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.type, 'image/jpeg');
  assert.equal(detectImageType(Buffer.from('<svg onload=alert(1)>....')), null);
});

test('booking validation: accepts valid input, rejects bad phone/email/missing consent/honeypot', () => {
  assert.ok(createBookingSchema.safeParse(validBooking()).success);
  assert.ok(!createBookingSchema.safeParse(validBooking({ email: 'x' })).success);
  assert.ok(createBookingSchema.safeParse(validBooking({ email: '', phone: '', channel: 'whatsapp' })).success, 'contact optional for WhatsApp');
  assert.ok(!createBookingSchema.safeParse(validBooking({ phone: 'abc' })).success);
  assert.ok(!createBookingSchema.safeParse(validBooking({ privacyAccepted: false })).success);
  assert.ok(!createBookingSchema.safeParse(validBooking({ website: 'spam' })).success);
  assert.ok(!createBookingSchema.safeParse(validBooking({ passengers: 0 })).success);
  const ret = createBookingSchema.safeParse(validBooking({ tripType: 'return' }));
  assert.ok(!ret.success && ret.error.issues.some((i) => i.path[0] === 'returnDate'));
  const same = createBookingSchema.safeParse(validBooking({ destination: 'empuriabrava' }));
  assert.ok(!same.success);
});

test('place normalisation', () => {
  assert.equal(normalizePlace('Castelló d’Empúries'), normalizePlace("castello d'empuries"));
});

test('emails: HTML-escaped and never claim confirmation for pending bookings', () => {
  const b = { reference: 'CD-270101-ABCDE', locale: 'en', customer: { name: '<script>x</script>', email: 'a@b.c', phoneCountryCode: '+34', phone: '600' }, pickup: 'A', destination: 'B', date: '2027-01-01', time: '10:00', passengers: 2, tripType: 'one_way', pricing: { type: 'quote' } };
  const m = __templates.customerMessage(b, { company: { brandName: 'X' }, contact: {} });
  assert.ok(!m.html.includes('<script>'));
  assert.match(m.text, /not confirmed yet/);
  assert.equal(esc('"&'), '&quot;&amp;');
});

test('admin password policy', () => {
  assert.ok(passwordProblems('short').length);
  assert.deepEqual(passwordProblems('LongEnough123'), []);
});
