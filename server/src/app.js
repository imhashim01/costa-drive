import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { globalLimiter, sanitizeInput } from './middleware/security.js';
import routes from './routes/index.js';
import { logger } from './utils/logger.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Behind Vercel/Render proxies: needed for correct client IPs (rate limits).
  if (env.TRUST_PROXY || env.isServerless) app.set('trust proxy', env.TRUST_PROXY || 1);

  app.use(
    helmet({
      // JSON API: lock everything down. Images are served with an explicit CORP header.
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-site' },
      hsts: env.isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
    }),
  );
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin) return cb(null, true); // same-origin, curl, server-to-server
        cb(null, env.allowedOrigins.includes(origin.replace(/\/$/, '')));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-Requested-With', 'Idempotency-Key'],
      maxAge: 7200, // browsers re-use the pre-flight answer for 2 h (fewer function calls)
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(sanitizeInput);

  if (!env.isTest) {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        if (req.path.startsWith('/api/media')) return;
        logger.info(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms`);
      });
      next();
    });
  }

  app.use('/api', globalLimiter, routes);
  app.get('/', (_req, res) => res.json({ name: 'COSTA DRIVE API', docs: '/api/health' }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
