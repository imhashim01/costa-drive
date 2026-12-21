// Vercel Function: the whole Express API runs here, on the same domain as the website.
// Same domain = no CORS pre-flight requests (half the function calls) and normal first-party cookies.
// vercel.json sends every /api/* request to this file; Express still sees the original URL.
import { env } from '../server/src/config/env.js';
import { connectDB } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';

// Created once per instance and reused by every request that instance serves (Fluid compute).
const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDB(env.MONGODB_URI);
  } catch {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: { code: 'DB_UNAVAILABLE', message: 'Servicio no disponible. Inténtalo de nuevo en unos minutos.' } }));
    return;
  }
  return app(req, res);
}
