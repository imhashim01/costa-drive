import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { forbidden } from '../utils/errors.js';

const limiterDefaults = {
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest && !process.env.TEST_RATE_LIMITS,
  handler: (_req, res) =>
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Demasiadas solicitudes. Inténtalo de nuevo en unos minutos.' } }),
};

export const globalLimiter = rateLimit({ ...limiterDefaults, windowMs: 15 * 60 * 1000, limit: 600 });
export const loginLimiter = rateLimit({ ...limiterDefaults, windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true });
export const bookingLimiter = rateLimit({ ...limiterDefaults, windowMs: 60 * 60 * 1000, limit: 10 });
export const lookupLimiter = rateLimit({ ...limiterDefaults, windowMs: 15 * 60 * 1000, limit: 30 });
export const reviewLimiter = rateLimit({ ...limiterDefaults, windowMs: 60 * 60 * 1000, limit: 5 });
export const quoteLimiter = rateLimit({ ...limiterDefaults, windowMs: 15 * 60 * 1000, limit: 120 });

/**
 * Recursively removes keys that start with "$" or contain "." from user input,
 * preventing MongoDB operator injection. Express 5 makes req.query read-only,
 * so the sanitised copy is exposed as req.safeQuery.
 */
function clean(value, depth = 0) {
  if (depth > 10) return undefined;
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = clean(v, depth + 1);
    }
    return out;
  }
  return value;
}

export function sanitizeInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body);
  req.safeQuery = clean({ ...req.query });
  if (req.params) for (const k of Object.keys(req.params)) if (typeof req.params[k] !== 'string') delete req.params[k];
  next();
}

/**
 * CSRF defence for cookie-authenticated requests: unsafe methods must come from
 * an allowed Origin and carry the custom header that browsers cannot send
 * cross-site without a CORS preflight.
 */
export function csrfGuard(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin && !env.allowedOrigins.includes(origin.replace(/\/$/, ''))) return next(forbidden('Origen no permitido.'));
  if (req.get('x-requested-with') !== 'costa-drive') return next(forbidden('Solicitud rechazada.'));
  next();
}
