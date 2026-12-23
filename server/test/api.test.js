// End-to-end API tests against a real MongoDB.
// Uses TEST_MONGODB_URI if set, otherwise starts mongodb-memory-server (downloads a MongoDB binary on first run).
import { H, futureDate, validBooking } from './helpers.js';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';

let mongod;
let app;
let skipReason = '';
let models;

before(async () => {
  try {
    let uri = process.env.TEST_MONGODB_URI;
    if (!uri) {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
    }
    await mongoose.connect(uri, { dbName: `costa_drive_test_${Date.now()}` });
    const { createApp } = await import('../src/app.js');
    app = createApp();
    const [{ Admin }, { SiteSettings }, { seedDemo }] = await Promise.all([
      import('../src/models/Admin.js'),
      import('../src/models/SiteSettings.js'),
      import('../src/scripts/seedDemo.js'),
    ]);
    await seedDemo();
    await Admin.create({ name: 'Owner', email: 'owner@test.local', role: 'owner', passwordHash: await Admin.hashPassword('OwnerPass1234') });
    await Admin.create({ name: 'Staff', email: 'staff@test.local', role: 'staff', passwordHash: await Admin.hashPassword('StaffPass1234') });
    models = { Admin, SiteSettings, ...(await import('../src/models/Booking.js')), ...(await import('../src/models/Route.js')), ...(await import('../src/models/PricingConfig.js')) };
  } catch (err) {
    skipReason = `MongoDB not available for integration tests: ${err.message}`;
    console.warn(`\n⚠ ${skipReason}\n  Set TEST_MONGODB_URI or allow mongodb-memory-server to download MongoDB.\n`);
  }
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  if (mongod) await mongod.stop();
});

const t = (name, fn) => test(name, async (ctx) => (skipReason ? ctx.skip(skipReason) : fn(ctx)));

async function login(email, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').set(H).send({ email, password });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return agent;
}

describe('auth', () => {
  t('login sets an httpOnly cookie and never returns the hash', async () => {
    const res = await request(app).post('/api/auth/login').set(H).send({ email: 'owner@test.local', password: 'OwnerPass1234' });
    assert.equal(res.status, 200);
    assert.match(res.headers['set-cookie'][0], /cd_session=.*HttpOnly/i);
    assert.equal(res.body.admin.passwordHash, undefined);
    const stored = await models.Admin.findOne({ email: 'owner@test.local' }).select('+passwordHash');
    assert.match(stored.passwordHash, /^\$2[aby]\$12\$/);
  });

  t('wrong password and unknown user give the same generic error; account locks after 5 failures', async () => {
    const a = await request(app).post('/api/auth/login').set(H).send({ email: 'nobody@test.local', password: 'x' });
    const b = await request(app).post('/api/auth/login').set(H).send({ email: 'staff@test.local', password: 'wrong' });
    assert.equal(a.status, 401);
    assert.equal(a.body.error.message, b.body.error.message);
    for (let i = 0; i < 4; i += 1) await request(app).post('/api/auth/login').set(H).send({ email: 'staff@test.local', password: 'wrong' });
    const locked = await request(app).post('/api/auth/login').set(H).send({ email: 'staff@test.local', password: 'StaffPass1234' });
    assert.equal(locked.status, 401);
    assert.match(locked.body.error.message, /bloqueada/);
    await models.Admin.updateOne({ email: 'staff@test.local' }, { lockedUntil: null, failedLogins: 0 });
  });

  t('me / logout-all invalidates existing tokens', async () => {
    const agent = await login('owner@test.local', 'OwnerPass1234');
    const cookie = (await request(app).post('/api/auth/login').set(H).send({ email: 'owner@test.local', password: 'OwnerPass1234' })).headers['set-cookie'][0].split(';')[0];
    assert.equal((await agent.get('/api/auth/me')).status, 200);
    assert.equal((await agent.post('/api/auth/logout-all').set(H)).status, 204);
    assert.equal((await request(app).get('/api/auth/me').set('Cookie', cookie)).status, 401);
  });
});

describe('public booking flow', () => {
  let created;

  t('creates a pending booking with a reference, server-side pricing and honest email status', async () => {
    const res = await request(app).post('/api/bookings').send(validBooking());
    assert.equal(res.status, 201, JSON.stringify(res.body));
    created = res.body.booking;
    assert.match(created.reference, /^TS-\d{6}-[A-Z0-9]{5}$/);
    assert.equal(created.status, 'pending');
    assert.equal(created.pricing.type, 'meter', 'default fare mode is the taximeter');
    assert.equal(created.emailSent, false, 'email not configured → never reported as sent');
    const stored = await models.Booking.findOne({ reference: created.reference });
    assert.equal(stored.notifications.customer, 'not_configured');
    assert.ok(stored.privacyAcceptedAt);
  });

  t('the client cannot inject a price or status', async () => {
    const res = await request(app).post('/api/bookings').send({ ...validBooking({ email: 'x@example.com' }), status: 'confirmed', pricing: { amount: 1 } });
    assert.equal(res.status, 201);
    assert.equal(res.body.booking.status, 'pending');
    assert.equal(res.body.booking.pricing.amount, null);
  });

  t('idempotency key returns the same booking on double submit', async () => {
    const key = '3f1c1d8e-8a8b-4c5d-9e0f-112233445566';
    const one = await request(app).post('/api/bookings').send(validBooking({ idempotencyKey: key }));
    const two = await request(app).post('/api/bookings').send(validBooking({ idempotencyKey: key }));
    assert.equal(one.status, 201);
    assert.equal(two.status, 200);
    assert.equal(one.body.booking.reference, two.body.booking.reference);
  });

  t('business rules: lead time, pickup zone, return after outbound, vehicle capacity', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const past = await request(app).post('/api/bookings').send(validBooking({ date: today, time: '00:00' }));
    assert.equal(past.status, 422);
    const zone = await request(app).post('/api/bookings').send(validBooking({ pickup: 'Barcelona' }));
    assert.equal(zone.status, 422);
    assert.equal(zone.body.error.details[0].field, 'pickup');
    const ret = await request(app).post('/api/bookings').send(validBooking({ tripType: 'return', returnDate: futureDate(3), returnTime: '09:00' }));
    assert.equal(ret.status, 422);
    const { Vehicle } = await import('../src/models/Vehicle.js');
    const small = await Vehicle.findOne({ category: 'standard' });
    const cap = await request(app).post('/api/bookings').send(validBooking({ vehicleId: small.id, passengers: 6 }));
    assert.equal(cap.status, 422);
  });

  t('phone is required unless the booking is sent through a configured WhatsApp', async () => {
    const noPhone = await request(app).post('/api/bookings').send(validBooking({ phone: '', email: '', channel: 'whatsapp' }));
    assert.equal(noPhone.status, 422, 'WhatsApp not configured yet');
    await models.SiteSettings.updateOne({ key: 'default' }, { $set: { 'contact.whatsapp': '34600000000' } });
    const wa = await request(app).post('/api/bookings').send(validBooking({ phone: '', email: '', channel: 'whatsapp', name: 'Wa Client' }));
    assert.equal(wa.status, 201, JSON.stringify(wa.body));
    assert.ok(wa.body.accessToken);
    const byToken = await request(app).get(`/api/bookings/reference/${wa.body.booking.reference}?token=${wa.body.accessToken}`);
    assert.equal(byToken.status, 200);
    const wrongToken = await request(app).get(`/api/bookings/reference/${wa.body.booking.reference}?token=${'x'.repeat(24)}`);
    assert.equal(wrongToken.status, 404);
    const stored = await models.Booking.findOne({ reference: wa.body.booking.reference });
    assert.equal(stored.source, 'whatsapp');
  });

  t('public lookup needs the matching email and hides the phone', async () => {
    const wrong = await request(app).get(`/api/bookings/reference/${created.reference}?email=other@example.com`);
    assert.equal(wrong.status, 404);
    const ok = await request(app).get(`/api/bookings/reference/${created.reference}?email=ana@example.com`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.booking.reference, created.reference);
    assert.equal(JSON.stringify(ok.body).includes('600 123 456'), false);
  });
});

describe('pricing', () => {
  t('fixed route price is snapshotted and unaffected by later tariff changes', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    assert.equal((await owner.patch('/api/admin/pricing/config').set(H).send({ fareMode: 'tariffs' })).status, 200);
    const r = await owner.post('/api/admin/pricing').set(H).send({ origin: 'Empuriabrava', destination: 'Roses', fixedFare: 25 });
    assert.equal(r.status, 201);
    const q = await request(app).post('/api/bookings/quote').send({ pickup: 'Roses', destination: 'empuriabrava' });
    assert.equal(q.body.pricing.type, 'fixed');
    assert.equal(q.body.pricing.amount, 25);
    const b = await request(app).post('/api/bookings').send(validBooking({ destination: 'Roses', email: 'p@example.com' }));
    assert.equal(b.body.booking.pricing.amount, 25);
    await owner.patch(`/api/admin/pricing/${r.body.item.id}`).set(H).send({ fixedFare: 99 });
    const stored = await models.Booking.findOne({ reference: b.body.booking.reference });
    assert.equal(stored.pricing.amount, 25);
  });

  t('estimates only appear once tariffs are configured', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const before = await request(app).post('/api/bookings/quote').send({ pickup: 'Empuriabrava', destination: 'Figueres' });
    assert.equal(before.body.pricing.type, 'quote');
    const cfg = await owner.patch('/api/admin/pricing/config').set(H).send({ estimatesEnabled: true, baseFare: 4, perKm: 1.1, minimumFare: 12 });
    assert.equal(cfg.status, 200);
    const afterQ = await request(app).post('/api/bookings/quote').send({ pickup: 'Empuriabrava', destination: 'Figueres' });
    assert.equal(afterQ.body.pricing.type, 'estimate');
    assert.ok(afterQ.body.pricing.amount >= 12);
    await owner.patch('/api/admin/pricing/config').set(H).send({ estimatesEnabled: false });
  });
});

describe('admin bookings', () => {
  t('list with search, filters and pagination', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const all = await owner.get('/api/bookings?limit=2&page=1');
    assert.equal(all.status, 200);
    assert.equal(all.body.items.length, 2);
    assert.ok(all.body.total >= 4);
    const search = await owner.get('/api/bookings?q=ana@example');
    assert.ok(search.body.items.every((b) => b.customer.email === 'ana@example.com'));
    const filtered = await owner.get(`/api/bookings?status=pending&from=${futureDate(1)}&to=${futureDate(5)}`);
    assert.ok(filtered.body.items.length >= 1);
    const regexAttack = await owner.get('/api/bookings?q=.*(a+)+$');
    assert.equal(regexAttack.status, 200, 'user search is regex-escaped');
  });

  t('status changes record timestamps and history; completed only after confirmed', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const b = await models.Booking.findOne({ 'customer.email': 'ana@example.com' });
    const bad = await owner.patch(`/api/bookings/${b.id}`).set(H).send({ status: 'completed' });
    assert.equal(bad.status, 422);
    const conf = await owner.patch(`/api/bookings/${b.id}`).set(H).send({ status: 'confirmed', confirmedFare: 40, statusNote: 'OK por teléfono' });
    assert.equal(conf.status, 200);
    assert.ok(conf.body.booking.confirmedAt);
    const done = await owner.patch(`/api/bookings/${b.id}`).set(H).send({ status: 'completed' });
    assert.ok(done.body.booking.completedAt);
    assert.deepEqual(done.body.booking.statusHistory.map((h) => h.status), ['pending', 'confirmed', 'completed']);
  });

  t('edit booking details re-validates the journey', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const b = await models.Booking.findOne({ 'customer.email': 'x@example.com' });
    const res = await owner.patch(`/api/bookings/${b.id}`).set(H).send({ passengers: 3, time: '12:15', adminNotes: 'Silla elevadora' });
    assert.equal(res.status, 200);
    assert.equal(res.body.booking.passengers, 3);
    const same = await owner.patch(`/api/bookings/${b.id}`).set(H).send({ destination: b.pickup });
    assert.equal(same.status, 422);
    const unknown = await owner.patch(`/api/bookings/${b.id}`).set(H).send({ reference: 'HACK' });
    assert.equal(unknown.status, 422, 'unknown fields rejected');
  });

  t('CSV export and dashboard statistics', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const csv = await owner.get('/api/admin/bookings/export.csv');
    assert.equal(csv.status, 200);
    assert.match(csv.headers['content-type'], /text\/csv/);
    assert.match(csv.text, /Referencia,Estado/);
    const stats = await owner.get('/api/admin/dashboard/stats');
    assert.equal(stats.status, 200);
    assert.equal(stats.body.total, await models.Booking.countDocuments());
    assert.equal(stats.body.last30Days.length, 30);
  });

  t('staff can manage bookings but not content or deletions', async () => {
    const staff = await login('staff@test.local', 'StaffPass1234');
    assert.equal((await staff.get('/api/bookings')).status, 200);
    assert.equal((await staff.get('/api/admin/settings')).status, 403);
    const b = await models.Booking.findOne();
    assert.equal((await staff.delete(`/api/bookings/${b.id}`).set(H)).status, 403);
  });

  t('owner can delete a booking', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const b = await models.Booking.findOne({ 'customer.email': 'p@example.com' });
    assert.equal((await owner.delete(`/api/bookings/${b.id}`).set(H)).status, 204);
    assert.equal(await models.Booking.countDocuments({ _id: b._id }), 0);
  });
});

describe('content management', () => {
  t('services CRUD; inactive services hidden publicly', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const created = await owner.post('/api/admin/services').set(H).send({ slug: 'bodas', name: { es: 'Bodas' }, active: false });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const pub = await request(app).get('/api/services');
    assert.ok(!pub.body.items.some((s) => s.slug === 'bodas'));
    assert.equal((await request(app).get('/api/services/bodas')).status, 404);
    await owner.patch(`/api/admin/services/${created.body.item.id}`).set(H).send({ active: true });
    assert.equal((await request(app).get('/api/services/bodas')).status, 200);
    const dup = await owner.post('/api/admin/services').set(H).send({ slug: 'bodas', name: { es: 'X' } });
    assert.equal(dup.status, 409);
    const xss = await owner.post('/api/admin/services').set(H).send({ slug: 'x', name: { es: 'X' }, image: 'javascript:alert(1)' });
    assert.equal(xss.status, 422);
    assert.equal((await owner.delete(`/api/admin/services/${created.body.item.id}`).set(H)).status, 204);
  });

  t('vehicles and testimonials CRUD', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const v = await owner.post('/api/admin/vehicles').set(H).send({ name: { es: 'Van' }, category: 'large', passengerCapacity: 7, luggageCapacity: 6 });
    assert.equal(v.status, 201);
    const tm = await owner.post('/api/admin/testimonials').set(H).send({ authorName: 'Marta', quote: 'Muy buen servicio', published: false });
    assert.equal(tm.status, 201);
    const pub = await request(app).get('/api/testimonials');
    assert.ok(!pub.body.items.some((x) => x.authorName === 'Marta'), 'unpublished testimonials hidden');
  });

  t('customers can send a review: saved hidden, approved in admin, then counted in the stars', async () => {
    const before = (await request(app).get('/api/testimonials')).body.stats;
    const bad = await request(app).post('/api/reviews').set(H).send({ authorName: 'A', rating: 9, quote: 'x', consent: false });
    assert.equal(bad.status, 422);
    const ok = await request(app).post('/api/reviews').set(H).send({ authorName: 'Hans M.', rating: 5, quote: 'Muy puntual al aeropuerto, gracias.', consent: true });
    assert.equal(ok.status, 201);
    const bot = await request(app).post('/api/reviews').set(H).send({ authorName: 'Bot', rating: 5, quote: 'spam spam spam', consent: true, website: 'x' });
    assert.equal(bot.status, 422); // honeypot must be empty
    let pub = await request(app).get('/api/testimonials');
    assert.ok(!pub.body.items.some((x) => x.authorName === 'Hans M.'), 'customer reviews wait for approval');
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const list = await owner.get('/api/admin/testimonials');
    const mine = list.body.items.find((x) => x.authorName === 'Hans M.');
    assert.equal(mine.origin, 'customer');
    assert.equal(mine.published, false);
    assert.equal((await owner.patch(`/api/admin/testimonials/${mine.id}`).set(H).send({ published: true })).status, 200);
    pub = await request(app).get('/api/testimonials');
    assert.ok(pub.body.items.some((x) => x.authorName === 'Hans M.' && x.rating === 5));
    assert.equal(pub.body.stats.count, before.count + 1);
    assert.ok(pub.body.stats.average >= 1 && pub.body.stats.average <= 5);
  });

  t('settings update validates contact formats and is public-readable', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const bad = await owner.patch('/api/admin/settings').set(H).send({ contact: { phone: '600 000' } });
    assert.equal(bad.status, 422);
    const ok = await owner.patch('/api/admin/settings').set(H).send({ contact: { phone: '+34600000000', whatsapp: '34600000000' }, company: { brandName: 'Taxi Selva', tagline: 'Empuriabrava' } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    const pub = await request(app).get('/api/settings');
    assert.equal(pub.body.settings.contact.phone, '+34600000000');
    assert.ok(pub.body.settings.places.length > 0);
    // Everything in one request, cacheable by the CDN.
    const site = await request(app).get('/api/site');
    assert.equal(site.status, 200);
    assert.equal(site.body.settings.contact.phone, '+34600000000');
    for (const k of ['services', 'vehicles', 'testimonials']) assert.ok(Array.isArray(site.body[k]), k);
    assert.equal(typeof site.body.reviews.count, 'number');
    assert.equal(site.body.pricing.fareMode, 'meter');
    assert.match(site.headers['cache-control'], /s-maxage=\d+/);
    assert.equal(site.body.settings.key, undefined);
  });

  t('image upload accepts real images only and serves them from GridFS', async () => {
    const owner = await login('owner@test.local', 'OwnerPass1234');
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5b1c1e10000000049454e44ae426082', 'hex');
    const up = await owner.post('/api/admin/media').set(H).attach('file', png, { filename: 'a.png', contentType: 'image/png' });
    assert.equal(up.status, 201, JSON.stringify(up.body));
    const get = await request(app).get(up.body.media.url);
    assert.equal(get.status, 200);
    assert.equal(get.headers['content-type'], 'image/png');
    const fake = await owner.post('/api/admin/media').set(H).attach('file', Buffer.from('<svg onload=alert(1)></svg>.......'), { filename: 'a.png', contentType: 'image/png' });
    assert.equal(fake.status, 400);
  });
});
