import { ValidationError } from '@/shared/errors/AppError';

import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';

export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      }));
      return next(new ValidationError('Dados inválidos', details));
    }
    if (source === 'body') {
      req.body = result.data;
    } else {
      Object.assign(req[source] as object, result.data);
    }
    next();
  };
}

export function correlationId(req: Request, res: Response, next: NextFunction): void {
  const id = req.headers['x-correlation-id'] ?? crypto.randomUUID();
  req.headers['x-correlation-id'] = id as string;
  res.setHeader('X-Correlation-Id', id);
  next();
}
