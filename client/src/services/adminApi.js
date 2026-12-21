import { api } from './api.js';

const crud = (path) => ({
  list: () => api.get(`/admin/${path}`).then((r) => r.data.items),
  create: (body) => api.post(`/admin/${path}`, body).then((r) => r.data.item),
  update: (id, body) => api.patch(`/admin/${path}/${id}`, body).then((r) => r.data.item),
  remove: (id) => api.delete(`/admin/${path}/${id}`),
});

export const adminApi = {
  login: (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data.admin),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  me: () => api.get('/auth/me').then((r) => r.data.admin),
  changePassword: (currentPassword, newPassword) => api.post('/auth/change-password', { currentPassword, newPassword }),

  stats: () => api.get('/admin/dashboard/stats').then((r) => r.data),
  bookings: {
    list: (params) => api.get('/bookings', { params }).then((r) => r.data),
    get: (id) => api.get(`/bookings/${id}`).then((r) => r.data.booking),
    update: (id, body) => api.patch(`/bookings/${id}`, body).then((r) => r.data.booking),
    remove: (id) => api.delete(`/bookings/${id}`),
    exportCsv: async (params) => {
      const r = await api.get('/admin/bookings/export.csv', { params, responseType: 'blob' });
      return r.data;
    },
  },
  services: crud('services'),
  vehicles: crud('vehicles'),
  testimonials: crud('testimonials'),
  routes: crud('pricing'),
  pricingConfig: {
    get: () => api.get('/admin/pricing/config').then((r) => r.data.config),
    update: (body) => api.patch('/admin/pricing/config', body).then((r) => r.data.config),
  },
  settings: {
    get: () => api.get('/admin/settings').then((r) => r.data.settings),
    update: (body) => api.patch('/admin/settings', body).then((r) => r.data.settings),
  },
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/admin/media', fd).then((r) => r.data.media);
  },
};
