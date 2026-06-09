import { ForbiddenError, UnauthorizedError } from '@/shared/errors/AppError';
import { ITokenPayload } from '@/shared/infra/http/protocols';

import jwt from 'jsonwebtoken';

import type { Request, Response, NextFunction } from 'express';
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Token de autenticação não fornecido'));
  }

  const token = authHeader.substring(7);
  const secret = process.env['JWT_SECRET'];
  if (!secret) return next(new Error('JWT_SECRET not configured'));

  try {
    const payload = jwt.verify(token, secret) as ITokenPayload;
    req.user = payload;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new UnauthorizedError('Token expirado'));
    }
    return next(new UnauthorizedError('Token inválido'));
  }
}

export function authorize(...roles: ITokenPayload['role'][]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new UnauthorizedError());
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError(`Acesso negado. Requer perfil: ${roles.join(' ou ')}`));
    }
    next();
  };
}

export function authorizeOwnerOrRoles(getResourceUserId: (req: Request) => string, ...roles: ITokenPayload['role'][]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new UnauthorizedError());
    const resourceUserId = getResourceUserId(req);
    if (req.user.sub === resourceUserId || roles.includes(req.user.role)) return next();
    next(new ForbiddenError());
  };
}
