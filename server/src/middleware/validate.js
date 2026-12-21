import { validationError } from '../utils/errors.js';

const formatIssues = (error) =>
  error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));

/**
 * Validates and replaces req.body / req.safeQuery / req.params with the parsed (coerced, stripped) data.
 * Unknown keys are removed by zod's default behaviour.
 */
export const validate =
  ({ body, query, params } = {}) =>
  (req, _res, next) => {
    if (params) {
      const r = params.safeParse(req.params);
      if (!r.success) return next(validationError(formatIssues(r.error)));
      req.validParams = r.data;
    }
    if (query) {
      const r = query.safeParse(req.safeQuery ?? {});
      if (!r.success) return next(validationError(formatIssues(r.error)));
      req.validQuery = r.data;
    }
    if (body) {
      const r = body.safeParse(req.body ?? {});
      if (!r.success) return next(validationError(formatIssues(r.error)));
      req.body = r.data;
    }
    next();
  };
