// Centralised, validated environment configuration.
// The server refuses to start in production with unsafe or missing settings.
import { z } from 'zod';

const bool = (def) =>
  z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : v === 'true' || v === '1'));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  // Comma-separated list of extra allowed origins (e.g. Vercel preview URLs).
  CORS_EXTRA_ORIGINS: z.string().default(''),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_SECURE: bool(false),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  BUSINESS_TIMEZONE: z.string().default('Europe/Madrid'),
  // Optional comma-separated DNS resolvers (e.g. 8.8.8.8,1.1.1.1) for networks that block SRV lookups.
  DNS_SERVERS: z.string().default(''),

  EMAIL_HOST: z.string().default(''),
  EMAIL_PORT: z.coerce.number().int().default(587),
  EMAIL_SECURE: bool(false),
  EMAIL_USER: z.string().default(''),
  EMAIL_PASSWORD: z.string().default(''),
  EMAIL_FROM: z.string().default(''),
  ADMIN_NOTIFICATION_EMAIL: z.string().default(''),
  SEND_CUSTOMER_EMAILS: bool(true),

  UPLOAD_MAX_MB: z.coerce.number().positive().default(4).transform((v) => Math.min(v, 4)), // Vercel rejects request bodies over 4.5 MB
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

function load() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    // eslint-disable-next-line no-console
    console.error(`\n[config] Invalid environment configuration:\n${issues}\n\nSee server/.env.example.\n`);
    process.exit(1);
  }
  const env = parsed.data;

  if (env.NODE_ENV === 'production') {
    const problems = [];
    if (!env.COOKIE_SECURE) problems.push('COOKIE_SECURE must be true in production');
    if (/change-me|example|secret123/i.test(env.JWT_SECRET)) problems.push('JWT_SECRET looks like a placeholder');
    if (env.CLIENT_URL.startsWith('http://localhost')) problems.push('CLIENT_URL must be your public frontend URL');
    if (env.COOKIE_SAMESITE === 'none' && !env.COOKIE_SECURE) problems.push('SameSite=None requires COOKIE_SECURE=true');
    if (problems.length) {
      // eslint-disable-next-line no-console
      console.error(`\n[config] Refusing to start in production:\n  - ${problems.join('\n  - ')}\n`);
      process.exit(1);
    }
  }

  // On Vercel the site and the API share one domain. Also accept the project's own *.vercel.app
  // addresses so the production URL and preview deployments work without extra settings.
  const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
    .filter(Boolean)
    .map((h) => `https://${h}`);
  env.allowedOrigins = [env.CLIENT_URL, ...env.CORS_EXTRA_ORIGINS.split(','), ...vercelOrigins]
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
  env.emailConfigured = Boolean(env.EMAIL_HOST && env.EMAIL_FROM);
  env.isProd = env.NODE_ENV === 'production';
  env.isTest = env.NODE_ENV === 'test';
  env.isServerless = Boolean(process.env.VERCEL);
  return Object.freeze(env);
}

export const env = load();
