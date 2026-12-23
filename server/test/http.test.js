// HTTP-layer tests that do not need a database: validation, auth, CSRF, CORS, headers, errors.
import { H, ORIGIN, validBooking } from './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

test('security headers are set and x-powered-by is hidden', async () => {
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.ok(res.headers['content-security-policy']);
  assert.deepEqual(res.body, { error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' } });
});

test('CORS allows the configured client with credentials and rejects others', async () => {
  const ok = await request(app).options('/api/bookings').set('Origin', ORIGIN).set('Access-Control-Request-Method', 'POST');
  assert.equal(ok.headers['access-control-allow-origin'], ORIGIN);
  assert.equal(ok.headers['access-control-allow-credentials'], 'true');
  const bad = await request(app).options('/api/bookings').set('Origin', 'https://evil.example').set('Access-Control-Request-Method', 'POST');
  assert.equal(bad.headers['access-control-allow-origin'], undefined);
});

test('admin endpoints require authentication', async () => {
  for (const [method, path] of [
    ['get', '/api/bookings'],
    ['get', '/api/bookings/0123456789abcdef01234567'],
    ['get', '/api/admin/dashboard/stats'],
    ['get', '/api/admin/services'],
    ['get', '/api/admin/settings'],
    ['get', '/api/auth/me'],
  ]) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `${method} ${path}`);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  }
});

test('forged or expired tokens are rejected before any database access', async () => {
  const forged = jwt.sign({ sub: '0123456789abcdef01234567', role: 'owner', v: 0 }, 'wrong-secret-wrong-secret-wrong-secret!!', { issuer: 'costa-drive', audience: 'costa-drive-admin' });
  const res = await request(app).get('/api/auth/me').set('Cookie', `cd_session=${forged}`);
  assert.equal(res.status, 401);
  const none = jwt.sign({ sub: 'x' }, '', { algorithm: 'none' });
  const res2 = await request(app).get('/api/auth/me').set('Cookie', `cd_session=${none}`);
  assert.equal(res2.status, 401);
});

test('CSRF guard: unsafe admin requests need the custom header and an allowed Origin', async () => {
  const noHeader = await request(app).patch('/api/bookings/0123456789abcdef01234567').set('Origin', ORIGIN).send({ status: 'confirmed' });
  assert.equal(noHeader.status, 403);
  const badOrigin = await request(app).patch('/api/admin/settings').set('Origin', 'https://evil.example').set('X-Requested-With', 'costa-drive').send({});
  assert.equal(badOrigin.status, 403);
  const login = await request(app).post('/api/auth/login').send({ email: 'a@b.c', password: 'x' });
  assert.equal(login.status, 403);
});

test('booking creation validates input on the server with field-level errors', async () => {
  const res = await request(app).post('/api/bookings').set(H).send(validBooking({ email: 'nope', passengers: 40, privacyAccepted: false }));
  assert.equal(res.status, 422);
  const fields = res.body.error.details.map((d) => d.field);
  assert.ok(fields.includes('email'));
  assert.ok(fields.includes('passengers'));
  assert.ok(fields.includes('privacyAccepted'));
});

test('NoSQL operator injection is stripped before validation', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .set(H)
    .send({ email: { $ne: null }, password: { $gt: '' } });
  assert.equal(res.status, 422);
});

test('public lookup requires a well-formed reference and email', async () => {
  const res = await request(app).get('/api/bookings/reference/CD-1?email=a@b.c');
  assert.equal(res.status, 422);
  const res2 = await request(app).get('/api/bookings/reference/CD-270101-ABCDE');
  assert.equal(res2.status, 422);
});

test('malformed JSON gives a clean 400', async () => {
  const res = await request(app).post('/api/bookings').set(H).set('Content-Type', 'application/json').send('{"a":');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'BAD_JSON');
});

test('rate limiter responds 429 after the login limit', async () => {
  process.env.TEST_RATE_LIMITS = '1';
  let last;
  for (let i = 0; i < 11; i += 1) last = await request(app).post('/api/auth/login').set(H).send({ email: 'x' });
  assert.equal(last.status, 429);
  delete process.env.TEST_RATE_LIMITS;
});

test('review form: validation runs before the database and the CSRF guard applies', async () => {
  const noHeader = await request(app).post('/api/reviews').set('Origin', ORIGIN).send({ authorName: 'Ana', rating: 5, quote: 'Excelente servicio', consent: true });
  assert.equal(noHeader.status, 403);
  const bad = await request(app).post('/api/reviews').set('Origin', ORIGIN).set('X-Requested-With', 'costa-drive').send({ authorName: 'A', rating: 6, quote: 'x' });
  assert.equal(bad.status, 422);
  for (const f of ['authorName', 'rating', 'quote', 'consent']) assert.ok(bad.body.error.details.some((d) => d.field === f || d.path === f), f);
});
