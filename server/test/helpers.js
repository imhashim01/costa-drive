// Must be imported before any application module (sets the environment the config loader reads).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-secret-that-is-long-enough-for-hs256-signing';
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:1/never-used';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.BUSINESS_TIMEZONE = 'Europe/Madrid';

export const ORIGIN = 'http://localhost:5173';
export const H = { Origin: ORIGIN, 'X-Requested-With': 'costa-drive' };

/** A pickup date `days` ahead in YYYY-MM-DD. */
export function futureDate(days = 3) {
  return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
}

export const validBooking = (over = {}) => ({
  name: 'Ana García',
  email: 'ana@example.com',
  phoneCountryCode: '+34',
  phone: '600 123 456',
  pickup: 'Empuriabrava',
  destination: 'Aeropuerto de Girona-Costa Brava',
  date: futureDate(3),
  time: '10:30',
  passengers: 2,
  tripType: 'one_way',
  childSeats: 0,
  privacyAccepted: true,
  locale: 'es',
  ...over,
});
