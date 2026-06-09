import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/audit-logs/factories/services/makeGetAuditLogByIdService', () => ({
  makeGetAuditLogByIdService: vi.fn(() => ({ execute: mockExecute })),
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
const LOG_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeAuditLog(overrides: Record<string, unknown> = {}) {
  return {
    id: LOG_ID,
    userId: 'uuid-user-001',
    user: null,
    actorId: 'uuid-user-001',
    actor: null,
    action: 'USER_CREATED',
    resource: 'User',
    resourceId: 'uuid-resource-001',
    details: { before: null, after: { name: 'Novo Usuário' } },
    ipAddress: '192.168.0.1',
    userAgent: 'Mozilla/5.0',
    createdAt: new Date('2026-01-15T10:00:00.000Z'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/audit-logs', auditLogRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/audit-logs/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com os dados do audit log', async () => {
      mockExecute.mockResolvedValue(makeAuditLog());

      const res = await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: LOG_ID,
        action: 'USER_CREATED',
        resource: 'User',
      });
    });

    it('deve repassar o id do param ao service', async () => {
      mockExecute.mockResolvedValue(makeAuditLog());

      await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ id: LOG_ID });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeAuditLog());

      const res = await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('ip_address');
      expect(res.body).toHaveProperty('user_agent');
      expect(res.body).toHaveProperty('resource_id');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/audit-logs/${LOG_ID}`);
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token expirado', async () => {
      const expiredToken = jwt.sign(
        { sub: 'uuid-user-001', role: 'ADMIN' },
        JWT_SECRET,
        { expiresIn: '-1s' },
      );

      const res = await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeAuditLog());

      const res = await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/audit-logs/${LOG_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o audit log não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('AuditLog'));

      const res = await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/audit-logs/${LOG_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
