import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories/makeAuditLogsRepository';
import type { Request, Response, NextFunction } from 'express';

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

const SKIP_URL_PREFIXES = ['/api/auth/login', '/api/auth/logout', '/api/auth/refresh'];

const AUDIT_STATUS_CODES = new Set([200, 201, 204, 401, 403]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function deriveResource(originalUrl: string): string {
  const path = originalUrl.split('?')[0].replace(/^\/api\/v1\//, '');
  return path.split('/')[0] ?? 'unknown';
}

function deriveResourceId(req: Request, originalUrl: string): string | null {
  if (req.params?.['id']) return req.params['id'] as string;

  const segments = originalUrl
    .split('?')[0]
    .replace(/^\/api\/v1\//, '')
    .split('/');
  return segments.find((s) => UUID_RE.test(s)) ?? null;
}

function deriveAction(method: string, originalUrl: string): string {
  const segments = originalUrl
    .split('?')[0]
    .replace(/^\/api\/v1\//, '')
    .split('/')
    .filter(Boolean);

  const lastSegment = segments[segments.length - 1];
  const isNamedAction = lastSegment && !UUID_RE.test(lastSegment) && segments.length > 1;

  if (isNamedAction) {
    return lastSegment.toUpperCase().replace(/-/g, '_');
  }

  switch (method) {
    case 'POST':
      return 'CREATE';
    case 'PATCH':
    case 'PUT':
      return 'UPDATE';
    case 'DELETE':
      return 'DELETE';
    default:
      return method;
  }
}

const SENSITIVE_KEYS = new Set(['password', 'token', 'secret', 'cpf', 'hash']);

function sanitizeBody(body: unknown): unknown {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  return Object.fromEntries(
    Object.entries(body as Record<string, unknown>).map(([k, v]) => [
      k,
      SENSITIVE_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : v,
    ]),
  );
}

export function auditMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!MUTATING_METHODS.has(req.method)) return next();

  const url = req.originalUrl ?? req.url;
  if (SKIP_URL_PREFIXES.some((prefix) => url.startsWith(prefix))) return next();

  res.on('finish', () => {
    if (!AUDIT_STATUS_CODES.has(res.statusCode)) return;

    const action = deriveAction(req.method, url);
    const resource = deriveResource(url);
    const resourceId = deriveResourceId(req, url);

    const details: Record<string, unknown> = {
      method: req.method,
      path: url.split('?')[0],
      statusCode: res.statusCode,
    };

    if (req.body && Object.keys(req.body).length > 0) {
      details['body'] = sanitizeBody(req.body);
    }

    if (res.statusCode === 401 || res.statusCode === 403) {
      details['denied'] = true;
    }

    const repository = makeAuditLogsRepository();

    repository.create({
      action,
      resource,
      resourceId,
      details: details as any,
      actorId: req.user?.sub ?? null,
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: (req.headers['user-agent'] as string | undefined) ?? null,
    });
  });

  next();
}
