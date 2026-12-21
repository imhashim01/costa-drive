import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';
import { SESSION_COOKIE, cookieOptions, signSession } from '../middleware/auth.js';
import { unauthorized } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

// Dummy hash with the same cost so unknown emails take as long as wrong passwords (prevents user enumeration by timing).
let dummyHash;
const getDummyHash = async () => (dummyHash ??= await bcrypt.hash('timing-equaliser-not-a-password', 12));

export async function login(req, res) {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email }).select('+passwordHash +tokenVersion +failedLogins +lockedUntil');
  const generic = 'Correo o contraseña incorrectos.';

  if (!admin) {
    await bcrypt.compare(password, await getDummyHash());
    throw unauthorized(generic);
  }
  if (admin.isLocked()) throw unauthorized('Cuenta bloqueada temporalmente por intentos fallidos. Inténtalo más tarde.');
  if (!admin.active) throw unauthorized(generic);

  const ok = await admin.verifyPassword(password);
  if (!ok) {
    await admin.registerFailedLogin();
    logger.warn('Failed admin login', { adminId: admin.id });
    throw unauthorized(generic);
  }

  admin.failedLogins = 0;
  admin.lockedUntil = null;
  admin.lastLoginAt = new Date();
  await admin.save();

  res.cookie(SESSION_COOKIE, signSession(admin), cookieOptions());
  res.json({ admin: admin.toJSON() });
}

export function logout(_req, res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(SESSION_COOKIE, opts);
  res.status(204).end();
}

/** Ends every session of the current admin (all devices). */
export async function logoutAll(req, res) {
  await Admin.updateOne({ _id: req.admin._id }, { $inc: { tokenVersion: 1 } });
  logout(req, res);
}

export function me(req, res) {
  res.json({ admin: req.admin.toJSON() });
}

export async function changePassword(req, res) {
  const admin = await Admin.findById(req.admin._id).select('+passwordHash +tokenVersion');
  if (!(await admin.verifyPassword(req.body.currentPassword))) throw unauthorized('La contraseña actual no es correcta.');
  admin.passwordHash = await Admin.hashPassword(req.body.newPassword);
  admin.tokenVersion += 1; // invalidate other sessions
  await admin.save();
  res.cookie(SESSION_COOKIE, signSession(admin), cookieOptions());
  res.json({ ok: true });
}
