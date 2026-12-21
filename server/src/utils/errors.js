export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.expose = true;
  }
}

export const badRequest = (message = 'Solicitud no válida', details) => new AppError(400, 'BAD_REQUEST', message, details);
export const validationError = (details) => new AppError(422, 'VALIDATION_ERROR', 'Revisa los datos introducidos.', details);
export const unauthorized = (message = 'Necesitas iniciar sesión.') => new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'No tienes permiso para esta acción.') => new AppError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Recurso no encontrado.') => new AppError(404, 'NOT_FOUND', message);
export const conflict = (message = 'Conflicto con el estado actual.') => new AppError(409, 'CONFLICT', message);

// Wrap async route handlers so rejected promises reach the error middleware.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
