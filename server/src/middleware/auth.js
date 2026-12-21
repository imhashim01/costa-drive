import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { forbidden, unauthorized } from '../utils/errors.js';

export const SESSION_COOKIE = 'cd_session';

export function signSession(admin) {
  return jwt.sign({ sub: admin.id, role: admin.role, v: admin.tokenVersion ?? 0 }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: 'HS256',
    issuer: 'costa-drive',
    audience: 'costa-drive-admin',
  });
}

function durationMs(v) {
  if (/^\d+$/.test(v)) return Number(v) * 1000;
  const m = /^(\d+)\s*([smhd])$/.exec(v);
  if (!m) return 8 * 60 * 60 * 1000;
  return Number(m[1]) * { s: 1e3, m: 6e4, h: 3.6e6, d: 8.64e7 }[m[2]];
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: '/api',
    maxAge: durationMs(env.JWT_EXPIRES_IN),
  };
}

/** Requires a valid session cookie belonging to an active admin. */
export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) throw unauthorized();
    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'costa-drive',
        audience: 'costa-drive-admin',
      });
    } catch {
      throw unauthorized('Tu sesión ha caducado. Inicia sesión de nuevo.');
    }
    const admin = await Admin.findById(payload.sub).select('+tokenVersion');
    if (!admin || !admin.active || admin.tokenVersion !== payload.v) throw unauthorized();
    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}

/** Role-based authorisation. Usage: requireRole('owner', 'admin') */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.admin) return next(unauthorized());
    if (!roles.includes(req.admin.role)) return next(forbidden());
    next();
  };
