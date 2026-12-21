/**
 * One-time administrator setup (there is deliberately no public registration page).
 *
 *   npm run create-admin                 → creates the first admin (role: owner)
 *   npm run create-admin -- --role=staff → adds another admin (requires an existing owner)
 *   npm run reset-admin-password         → sets a new password for ADMIN_EMAIL / prompted email
 *
 * Credentials come from ADMIN_EMAIL / ADMIN_NAME / ADMIN_PASSWORD environment variables
 * or, if missing, are asked for interactively (the password is not echoed).
 * Remove ADMIN_PASSWORD from .env after running.
 */
import readline from 'node:readline';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Admin, ROLES } from '../models/Admin.js';
import { passwordProblems } from '../utils/password.js';
import { ensureIndexes } from '../utils/indexes.js';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else rl.output.write('*');
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer.trim());
    });
  });
}

async function main() {
  await connectDB(env.MONGODB_URI);
  await ensureIndexes(); // production databases get their indexes here (the API never builds them)
  const reset = Boolean(args.reset);
  const email = (process.env.ADMIN_EMAIL || (await ask('Email del administrador: '))).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email no válido');

  const password = process.env.ADMIN_PASSWORD || (await ask('Contraseña (mín. 12, mayúsc., minúsc. y número): ', { hidden: true }));
  const problems = passwordProblems(password);
  if (problems.length) throw new Error(`La contraseña necesita: ${problems.join(', ')}`);

  if (reset) {
    const admin = await Admin.findOne({ email }).select('+tokenVersion');
    if (!admin) throw new Error(`No existe ningún administrador con el email ${email}`);
    admin.passwordHash = await Admin.hashPassword(password);
    admin.tokenVersion += 1;
    admin.failedLogins = 0;
    admin.lockedUntil = null;
    await admin.save();
    console.log(`✔ Contraseña actualizada para ${email}. Las sesiones abiertas se han cerrado.`);
    return;
  }

  const existingOwner = await Admin.exists({ role: 'owner' });
  const role = existingOwner ? args.role || 'admin' : 'owner';
  if (!ROLES.includes(role)) throw new Error(`Rol no válido. Usa: ${ROLES.join(', ')}`);
  if (existingOwner && !args.role) {
    throw new Error('Ya existe un administrador principal. Para añadir otro usa --role=admin o --role=staff; para cambiar una contraseña usa npm run reset-admin-password.');
  }
  if (await Admin.exists({ email })) throw new Error('Ya existe un administrador con ese email.');

  const name = process.env.ADMIN_NAME || (await ask('Nombre: ')) || 'Administrador';
  await Admin.create({ name, email, role, passwordHash: await Admin.hashPassword(password) });
  console.log(`✔ Administrador creado: ${email} (${role}).`);
  if (process.env.ADMIN_PASSWORD) console.log('  Elimina ADMIN_PASSWORD de tu .env ahora que ya no es necesaria.');
}

main()
  .catch((err) => {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
