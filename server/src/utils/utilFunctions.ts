import { Request, Response, NextFunction } from 'express';
import { z, ZodError, type ZodTypeAny } from 'zod';

import AppError from './AppError';
import catchAsync from './catchAsync';

type Schema = {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
};

const formatZodIssue = (issue: z.core.$ZodIssue): string => {
  const field = issue.path.join('.') || 'Field';

  switch (issue.code) {
    case 'invalid_type':
      if (issue.input === undefined) {
        return `${field} is required.`;
      }
      return `${field} must be a ${issue.expected}.`;

    case 'too_small':
      if (issue.origin === 'number') {
        return `${field} must be at least ${issue.minimum}.`;
      }

      if (issue.origin === 'string') {
        return `${field} must contain at least ${issue.minimum} characters.`;
      }

      if (issue.origin === 'array') {
        return `${field} must contain at least ${issue.minimum} item(s).`;
      }

      return issue.message;

    case 'too_big':
      if (issue.origin === 'number') {
        return `${field} must not exceed ${issue.maximum}.`;
      }

      if (issue.origin === 'string') {
        return `${field} must not exceed ${issue.maximum} characters.`;
      }

      return issue.message;

    case 'invalid_format':
      return `${field} is invalid.`;

    case 'invalid_value':
      return `${field} has an invalid value.`;

    default:
      return issue.message;
  }
};

export const validateRequest = (schema: Schema) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schema.body) {
        req.body = schema.body.parse(req.body);
      }

      if (schema.query) {
        Object.assign(req.query, schema.query.parse(req.query));
      }

      if (schema.params) {
        req.params = schema.params.parse(req.params) as typeof req.params;
      }

      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const formattedErrors = err.issues.map(formatZodIssue);

        return next(new AppError(formattedErrors.join(', '), 400));
      }

      return next(err);
    }
  });
};
