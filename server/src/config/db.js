import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

// NoSQL-injection defence lives in the request layer: sanitizeInput strips $-prefixed keys and
// every handler validates input with zod before it reaches a query.

// Some networks/routers/VPNs refuse the DNS SRV lookups that mongodb+srv:// URIs need
// ("querySrv ECONNREFUSED"). DNS_SERVERS lets Node use specific resolvers instead.
if (env.DNS_SERVERS) {
  const servers = env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean);
  dns.setServers(servers);
  logger.info(`Using DNS servers: ${servers.join(', ')}`);
}

// One connection per server instance. On Vercel (Fluid compute) an instance serves many requests,
// so the promise is cached and reused instead of reconnecting on every request.
let connecting = null;

export function connectDB(uri) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (!connecting) {
    connecting = openConnection(uri).catch((err) => {
      connecting = null; // let the next request try again
      throw err;
    });
  }
  return connecting;
}

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));

async function openConnection(uri) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10_000,
      // Serverless: few connections per instance, closed when idle (Atlas free tier allows 500 in total).
      maxPoolSize: env.isServerless ? 5 : 10,
      maxIdleTimeMS: 60_000,
      // Building indexes on every cold start wastes CPU and database time. In production they are
      // created once by `npm run create-admin` / `npm run db:indexes` (see README).
      autoIndex: !env.isProd,
    });
  } catch (err) {
    if (/querySrv|ENOTFOUND|ECONNREFUSED/.test(err.message) && uri.startsWith('mongodb+srv://')) {
      logger.error(
        'DNS lookup for the Atlas cluster failed. Set DNS_SERVERS=8.8.8.8,1.1.1.1 in server/.env, ' +
          'turn off any VPN, or use the standard (non-SRV) connection string from Atlas.',
      );
    } else if (/Server selection timed out|whitelist|IP/i.test(err.message)) {
      logger.error('Could not reach MongoDB. In Atlas → Network Access, allow your current IP address (on Vercel: 0.0.0.0/0).');
    }
    throw err;
  }
  logger.info(`MongoDB connected (${mongoose.connection.name})`);
  return mongoose.connection;
}

/** Creates/updates every index (unique booking references, admin emails, etc.). Run once per database. */
export async function syncAllIndexes() {
  const names = mongoose.modelNames();
  for (const name of names) await mongoose.model(name).syncIndexes();
  return names;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
