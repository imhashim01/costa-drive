import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import * as auth from '../controllers/authController.js';
import * as bookings from '../controllers/bookingController.js';
import * as content from '../controllers/contentController.js';
import * as media from '../controllers/mediaController.js';
import { dashboardStats } from '../controllers/statsController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { bookingLimiter, csrfGuard, loginLimiter, lookupLimiter, quoteLimiter, reviewLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import {
  createBookingSchema,
  listBookingsQuery,
  lookupQuery,
  quoteSchema,
  referenceParams,
  updateBookingSchema,
} from '../validators/booking.js';
import { idParams } from '../validators/common.js';
import { passwordProblems } from '../utils/password.js';
import {
  pricingConfigSchema,
  routeSchema,
  routeUpdateSchema,
  serviceSchema,
  serviceUpdateSchema,
  settingsSchema,
  reviewSubmitSchema,
  testimonialSchema,
  testimonialUpdateSchema,
  vehicleSchema,
  vehicleUpdateSchema,
} from '../validators/content.js';

const router = Router();
const manage = requireRole('owner', 'admin'); // content/settings/deletes
const staff = requireRole('owner', 'admin', 'staff'); // booking handling

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

// ---- Health ----
router.get('/health', (_req, res) => {
  const db = mongoose.connection.readyState === 1;
  res.status(db ? 200 : 503).json({ status: db ? 'ok' : 'degraded', db, emailConfigured: env.emailConfigured });
});

// ---- Auth ----
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200) });
const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z
    .string()
    .max(200)
    .refine((p) => passwordProblems(p).length === 0, 'Mínimo 12 caracteres con mayúsculas, minúsculas y números'),
});
router.post('/auth/login', loginLimiter, csrfGuard, validate({ body: loginSchema }), auth.login);
router.post('/auth/logout', csrfGuard, auth.logout);
router.post('/auth/logout-all', csrfGuard, requireAuth, auth.logoutAll);
router.get('/auth/me', requireAuth, auth.me);
router.post('/auth/change-password', csrfGuard, requireAuth, validate({ body: passwordSchema }), auth.changePassword);

// ---- Public content ----
router.get('/services', content.listServices);
router.get('/services/:slug', validate({ params: z.object({ slug: z.string().regex(/^[a-z0-9-]{1,80}$/) }) }), content.getService);
router.get('/vehicles', content.listVehicles);
router.get('/testimonials', content.listTestimonials);
router.post('/reviews', reviewLimiter, csrfGuard, validate({ body: reviewSubmitSchema }), content.submitReview);
router.get('/pricing', content.getPricing);
router.get('/settings', content.getSettings);
router.get('/site', content.getSite); // all public content in one cached request
router.get('/media/:id', media.serve);

// ---- Public bookings ----
router.post('/bookings', bookingLimiter, validate({ body: createBookingSchema }), bookings.create);
router.post('/bookings/quote', quoteLimiter, validate({ body: quoteSchema }), bookings.quote);
router.get('/bookings/reference/:reference', lookupLimiter, validate({ params: referenceParams, query: lookupQuery }), bookings.lookup);

// ---- Admin: bookings ----
router.get('/bookings', requireAuth, staff, validate({ query: listBookingsQuery }), bookings.list);
router.get('/bookings/:id', requireAuth, staff, validate({ params: idParams }), bookings.getOne);
router.patch('/bookings/:id', csrfGuard, requireAuth, staff, validate({ params: idParams, body: updateBookingSchema }), bookings.update);
router.delete('/bookings/:id', csrfGuard, requireAuth, manage, validate({ params: idParams }), bookings.remove);

// Everything under /admin requires an authenticated admin; unsafe methods also pass the CSRF guard.
const admin = Router();
admin.use(csrfGuard, requireAuth);
admin.get('/dashboard/stats', staff, dashboardStats);
admin.get('/bookings/export.csv', staff, validate({ query: listBookingsQuery.omit({ page: true, limit: true }) }), bookings.exportCsv);

const crudRoutes = (path, ctl, createSchema, updateSchema) => {
  admin.get(path, manage, ctl.list);
  admin.post(path, manage, validate({ body: createSchema }), ctl.create);
  admin.patch(`${path}/:id`, manage, validate({ params: idParams, body: updateSchema }), ctl.update);
  admin.delete(`${path}/:id`, manage, validate({ params: idParams }), ctl.remove);
};
crudRoutes('/services', content.serviceCrud, serviceSchema, serviceUpdateSchema);
crudRoutes('/vehicles', content.vehicleCrud, vehicleSchema, vehicleUpdateSchema);
crudRoutes('/testimonials', content.testimonialCrud, testimonialSchema, testimonialUpdateSchema);

admin.get('/pricing/config', manage, content.getPricingConfig);
admin.patch('/pricing/config', manage, validate({ body: pricingConfigSchema }), content.updatePricingConfig);
crudRoutes('/pricing', content.routeCrud, routeSchema, routeUpdateSchema); // fixed routes

admin.get('/settings', manage, content.getAdminSettings);
admin.patch('/settings', manage, validate({ body: settingsSchema }), content.updateSettings);
admin.post('/media', manage, upload.single('file'), media.upload);

router.use('/admin', admin);

export default router;
