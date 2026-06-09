import { AppError } from '@/shared/errors/AppError';
import { logger } from '@/shared/helpers/logger';

import type { Request, Response, NextFunction } from 'express';

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown[];
    correlationId?: string;
  };
}

export function errorMiddleware(err: Error, req: Request, res: Response, _next: NextFunction): void {
  const correlationId = req.headers['x-correlation-id'] as string | undefined;

  if (err instanceof AppError) {
    const body: ErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
        ...(correlationId ? { correlationId } : {}),
      },
    };

    if (err.statusCode >= 500) {
     // logger.error({ err, correlationId, path: req.path }, 'Application error');
      
    } else {
     // logger.warn({ code: err.code, message: err.message, path: req.path }, 'Client error');
    }

    res.status(err.statusCode).json(body);
    return;
  }

  //logger.error({ err, correlationId, path: req.path, method: req.method }, 'Unhandled error');

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor',
      ...(correlationId ? { correlationId } : {}),
    },
  });
}

export function notFoundMiddleware(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Rota ${req.method} ${req.path} não encontrada`,
    },
  });
}
