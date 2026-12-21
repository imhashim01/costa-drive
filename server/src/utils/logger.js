// Minimal structured logger (JSON in production, readable in development).
// Never pass passwords, tokens or full customer records to it.
const levels = { debug: 10, info: 20, warn: 30, error: 40 };
const current = levels[process.env.LOG_LEVEL] ?? levels.info;
const silent = process.env.NODE_ENV === 'test' && !process.env.DEBUG_TESTS;
const json = process.env.NODE_ENV === 'production';

function write(level, msg, meta) {
  if (silent || levels[level] < current) return;
  const line = json
    ? JSON.stringify({ t: new Date().toISOString(), level, msg, ...meta })
    : `[${new Date().toISOString()}] ${level.toUpperCase()} ${msg}${meta ? ' ' + JSON.stringify(meta) : ''}`;
  // eslint-disable-next-line no-console
  (level === 'error' ? console.error : level === 'warn' ? console.warn : console.log)(line);
}

export const logger = {
  debug: (m, meta) => write('debug', m, meta),
  info: (m, meta) => write('info', m, meta),
  warn: (m, meta) => write('warn', m, meta),
  error: (m, meta) => write('error', m, meta),
};
