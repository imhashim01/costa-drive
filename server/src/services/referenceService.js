import { randomInt } from 'node:crypto';

// Unambiguous alphabet (no 0/O, 1/I/L) so references are easy to read over the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Format: TS-YYMMDD-XXXXX (older bookings: CD-…)  (≈ 28 million combinations per day; uniqueness is also enforced by a DB index). */
export function generateReference(now = new Date()) {
  const y = String(now.getUTCFullYear()).slice(2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  let suffix = '';
  for (let i = 0; i < 5; i += 1) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `TS-${y}${m}${d}-${suffix}`;
}
