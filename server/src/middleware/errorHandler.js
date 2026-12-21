import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' } });
}

// Central error handler: consistent JSON shape, no stack traces or internals leaked to clients.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = 500;
  let body = { code: 'INTERNAL_ERROR', message: 'Se ha producido un error inesperado. Inténtalo de nuevo.' };

  if (err instanceof AppError) {
    status = err.status;
    body = { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) };
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 422;
    body = {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos introducidos.',
      details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    };
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    body = { code: 'BAD_REQUEST', message: 'Identificador no válido.' };
  } else if (err?.code === 11000) {
    status = 409;
    body = { code: 'DUPLICATE', message: 'Ya existe un registro con ese valor.', details: Object.keys(err.keyValue || {}).map((f) => ({ field: f, message: 'Duplicado' })) };
  } else if (err instanceof multer.MulterError) {
    status = 400;
    body = { code: 'UPLOAD_ERROR', message: err.code === 'LIMIT_FILE_SIZE' ? `La imagen supera ${env.UPLOAD_MAX_MB} MB.` : 'Archivo no válido.' };
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    body = { code: 'BAD_JSON', message: 'JSON mal formado.' };
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    body = { code: 'PAYLOAD_TOO_LARGE', message: 'La solicitud es demasiado grande.' };
  }

  if (status >= 500) {
    logger.error('Unhandled error', { path: req.path, method: req.method, err: err?.message, stack: env.isProd ? undefined : err?.stack });
  }
  res.status(status).json({ error: body });
}
