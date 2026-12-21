import axios from 'axios';
import { API_URL } from '../config/site.js';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true, // admin session cookie (httpOnly, never readable from JS)
  timeout: 20000,
});

// The anti-CSRF header is only needed on requests that change data. Leaving it off GET requests
// keeps them "simple" for the browser, so a cross-domain API needs no extra pre-flight request
// (= half the function calls on Vercel).
for (const m of ['post', 'put', 'patch', 'delete']) api.defaults.headers[m]['X-Requested-With'] = 'costa-drive';

/** Normalises any API/network error into { status, code, message, fieldErrors }. */
export function toApiError(err) {
  if (!err?.response) {
    return { status: 0, code: 'NETWORK', message: 'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.', fieldErrors: {} };
  }
  const e = err.response.data?.error || {};
  const fieldErrors = {};
  for (const d of e.details || []) if (d.field && !fieldErrors[d.field]) fieldErrors[d.field] = d.message;
  return { status: err.response.status, code: e.code || 'ERROR', message: e.message || 'Se ha producido un error.', fieldErrors };
}

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401 && onUnauthorized && !err.config?.url?.includes('/auth/')) onUnauthorized();
    return Promise.reject(err);
  },
);
