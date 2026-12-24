import './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoRoutes, demoSettings, demoServices, REMOVED_FARES } from '../src/scripts/seedDemo.js';
import { zhPatches, FARE_CHANGES } from '../src/scripts/updateContent.js';
import { createBookingSchema } from '../src/validators/booking.js';
import { __templates } from '../src/services/emailService.js';
import { LOCALES } from '../src/models/shared.js';
import { validBooking } from './helpers.js';

test('client fares: Roses Almadrava 28/32 and Empuriabrava bus removed', () => {
  const roses = demoRoutes.find((r) => r.destination === 'Roses Almadrava');
  assert.equal(roses.fixedFare, 28);
  assert.equal(roses.fareNight, 32);
  for (const name of REMOVED_FARES) assert.ok(!demoRoutes.some((r) => r.destination === name));
  assert.deepEqual(FARE_CHANGES.find((f) => f.destination === 'Roses Almadrava'), { destination: 'Roses Almadrava', fixedFare: 28, fareNight: 32 });
});

test('Chinese is a site language and seed texts have Chinese', () => {
  assert.ok(LOCALES.includes('zh'));
  assert.ok(demoSettings.hero.titleEnd.zh);
  assert.ok(demoServices.every((s) => s.name.zh));
});

test('zhPatches fills only empty Chinese fields', () => {
  const doc = { hero: { eyebrow: { es: 'Servicio de taxi · Empuriabrava', en: 'x' } }, items: [{ t: { es: 'Hotel', en: 'Hotel', zh: '自定义' } }] };
  assert.deepEqual(zhPatches(doc), { 'hero.eyebrow.zh': '出租车服务 · 恩普里亚布拉瓦' });
});

test('booking accepts a fixed-price request and the email says so', () => {
  const p = createBookingSchema.safeParse({ ...validBooking(), fareAgreement: 'fixed', locale: 'zh' });
  assert.ok(p.success, JSON.stringify(p.error?.issues));
  assert.equal(p.data.fareAgreement, 'fixed');
  assert.equal(createBookingSchema.parse(validBooking()).fareAgreement, 'meter');
  assert.equal(createBookingSchema.safeParse({ ...validBooking(), fareAgreement: 'cheap' }).success, false);
  const b = { ...p.data, reference: 'TS-261224-ABCDE', customer: { name: 'Li', phone: '', email: '' }, pricing: { type: 'meter' }, returnTrip: {}, source: 'whatsapp' };
  assert.match(__templates.customerMessage(b, {}).text, /固定价格/);
  assert.match(__templates.adminMessage(b).text, /PRECIO CERRADO/);
});
