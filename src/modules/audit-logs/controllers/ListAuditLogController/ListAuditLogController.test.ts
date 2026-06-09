import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/audit-logs/factories/services/makeListAuditLogService', () => ({
  makeListAuditLogService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { auditLogRouter } from '@/modules/audit-logs/routes/audit-log.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeAuditLog(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-log-001',
    userId: 'uuid-user-001',
    user: null,
    actorId: 'uuid-user-001',
    actor: null,
    action: 'USER_CREATED',
    resource: 'User',
    resourceId: 'uuid-resource-001',
    details: null,
    ipAddress: '127.0.0.1',
    userAgent: 'test-agent',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/audit-logs', auditLogRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/audit-logs', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com dados paginados', async () => {
      const logs = [makeAuditLog(), makeAuditLog({ id: 'uuid-log-002' })];
      mockExecute.mockResolvedValue({ logs, total: 2 });

      const res = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({
        total: 2,
        page: 1,
        has_next: false,
        has_prev: false,
        total_pages: 1,
      });
    });

    it('deve retornar lista vazia quando não há logs', async () => {
      mockExecute.mockResolvedValue({ logs: [], total: 0 });

      const res = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta.total).toBe(0);
    });

    it('deve repassar parâmetros de paginação ao service', async () => {
      mockExecute.mockResolvedValue({ logs: [], total: 0 });

      await request(app)
        .get('/api/audit-logs')
        .query({ page: '3', limit: '10' })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ page: 3, limit: 10 }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/audit-logs');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue({ logs: [], total: 0 });

      const res = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/audit-logs')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação de query ────────────────────────────────────────────────────
  describe('validação de query', () => {
    it('deve retornar 422 quando actorId não é UUID válido', async () => {
      const res = await request(app)
        .get('/api/audit-logs')
        .query({ actorId: 'nao-e-uuid' })
        .set('Authorization', `Bearer ${makeToken()}`);
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando resourceId não é UUID válido', async () => {
      const res = await request(app)
        .get('/api/audit-logs')
        .query({ resourceId: 'nao-e-uuid' })
        .set('Authorization', `Bearer ${makeToken()}`);
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando page é menor que 1', async () => {
      const res = await request(app)
        .get('/api/audit-logs')
        .query({ page: '0' })
        .set('Authorization', `Bearer ${makeToken()}`);
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando a query é inválida', async () => {
      await request(app)
        .get('/api/audit-logs')
        .query({ actorId: 'invalido' })
        .set('Authorization', `Bearer ${makeToken()}`);
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
