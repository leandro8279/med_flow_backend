import { randomUUID } from 'crypto';

import type { Request, Response, NextFunction } from 'express';

export function correlationMiddleware(req: Request, res: Response, next: NextFunction): void {
  const existing = req.headers['x-correlation-id'];
  const correlationId = Array.isArray(existing) ? existing[0] : (existing ?? randomUUID());

  req.headers['x-correlation-id'] = correlationId;
  req.correlationId = correlationId;

  res.setHeader('X-Correlation-Id', correlationId);

  next();
}
