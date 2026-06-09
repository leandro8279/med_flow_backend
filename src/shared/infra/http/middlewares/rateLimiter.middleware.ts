import { rateConfig } from '@/config/rate';

import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

import type { Request, Response } from 'express';

export const defaultRateLimiter = rateLimit({
  windowMs: rateConfig.WINDOW_MS,
  max: rateConfig.MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  keyGenerator: (req) => {
    const user = (req as Request).user;
    if (user) return `rl:user:${user.sub}`;
    return `rl:ip:${ipKeyGenerator(req.ip ?? '127.0.0.1')}`;
  },
  handler: (_req: Request, res: Response) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Muitas requisições. Tente novamente em breve.',
      },
    });
  },
});

export const authRateLimiter = rateLimit({
  windowMs: rateConfig.WINDOW_MS,
  max: rateConfig.AUTH_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  keyGenerator: (req) => `rl:auth:${ipKeyGenerator(req.ip ?? '127.0.0.1')}`,
  handler: (_req: Request, res: Response) => {
    res.status(429).json({
      error: {
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        message: 'Muitas tentativas de login. Aguarde 15 minutos.',
      },
    });
  },
});
