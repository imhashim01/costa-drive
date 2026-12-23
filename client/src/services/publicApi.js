import { api } from './api.js';

export const publicApi = {
  /** Customer review from /valorar (saved hidden until approved). */
  submitReview: (body) => api.post('/reviews', body).then((r) => r.data),
  /** All public content in one CDN-cached request (settings, services, vehicles, pricing, testimonials). */
  site: () => api.get('/site').then((r) => r.data),
  settings: () => api.get('/settings').then((r) => r.data.settings),
  services: () => api.get('/services').then((r) => r.data.items),
  service: (slug) => api.get(`/services/${encodeURIComponent(slug)}`).then((r) => r.data.item),
  vehicles: () => api.get('/vehicles').then((r) => r.data.items),
  testimonials: () => api.get('/testimonials').then((r) => r.data.items),
  pricing: () => api.get('/pricing').then((r) => r.data),
  quote: (body, signal) => api.post('/bookings/quote', body, { signal }).then((r) => r.data.pricing),
  createBooking: (body) => api.post('/bookings', body).then((r) => r.data),
  /** Look up with { token } (saved by this browser at booking time) or { email }. */
  lookupBooking: (reference, { email, token } = {}) =>
    api.get(`/bookings/reference/${encodeURIComponent(reference)}`, { params: token ? { token } : { email } }).then((r) => r.data.booking),
};
