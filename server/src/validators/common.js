import { z } from 'zod';
import { LOCALES } from '../models/shared.js';
import { isValidDateString } from '../utils/time.js';

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Identificador no válido');
export const idParams = z.object({ id: objectId });

export const trimmed = (max, min = 0) =>
  z
    .string()
    .trim()
    .min(min, min ? `Mínimo ${min} caracteres` : undefined)
    .max(max, `Máximo ${max} caracteres`);

export const optionalText = (max) => trimmed(max).optional().default('');

export const localized = (max, { requireEs = false } = {}) =>
  z
    .object(
      Object.fromEntries(
        LOCALES.map((l) => [l, l === 'es' && requireEs ? trimmed(max, 1) : trimmed(max).optional().default('')]),
      ),
    )
    .strip();

export const dateString = z.string().refine(isValidDateString, 'Fecha no válida (AAAA-MM-DD)');
export const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora no válida (HH:mm)');

// Accept only our own media URLs or site-relative image paths (no javascript:, data:, external hosts).
export const imageUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^\/api\/media\/[a-f0-9]{24}$/.test(v) || /^\/images\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i.test(v), 'Imagen no válida')
  .optional()
  .default('');

export const booleanish = z.union([z.boolean(), z.enum(['true', 'false'])]).transform((v) => v === true || v === 'true');

export const pagination = {
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
