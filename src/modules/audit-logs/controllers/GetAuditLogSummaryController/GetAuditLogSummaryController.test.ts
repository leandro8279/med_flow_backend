import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/audit-logs/factories/services/makeGetAuditLogSummaryService', () => ({
  makeGetAuditLogSummaryService: vi.fn(() => ({ execute: mockExecute })),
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

function makeSummary(overrides: Record<string, unknown> = {}) {
  return {
    totalEvents: 150,
    deniedEvents: 12,
    byResource: [{ resource: 'User', count: 80 }, { resource: 'Appointment', count: 70 }],
    byAction: [{ action: 'USER_CREATED', count: 50 }, { action: 'LOGIN', count: 100 }],
    topActors: [],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/audit-logs', auditLogRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/audit-logs/summary', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o resumo dos audit logs', async () => {
      mockExecute.mockResolvedValue(makeSummary());

      const res = await request(app)
        .get('/api/audit-logs/summary')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        total_events: 150,
        denied_events: 12,
        by_resource: expect.any(Array),
        by_action: expect.any(Array),
        top_actors: expect.any(Array),
      });
    });

    it('deve funcionar sem parâmetros de query (from/to opcionais)', async () => {
      mockExecute.mockResolvedValue(makeSummary());

      const res = await request(app)
        .get('/api/audit-logs/summary')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
    });

    it('deve repassar from/to como objetos Date ao service quando fornecidos via query', async () => {
      mockExecute.mockResolvedValue(makeSummary());

      const from = '2026-01-01T00:00:00.000Z';
      const to = '2026-06-30T23:59:59.000Z';

      await request(app)
        .get('/api/audit-logs/summary')
        .query({ from, to })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({
        from: new Date(from),
        to: new Date(to),
      });
    });

    it('deve passar undefined quando from/to não são fornecidos', async () => {
      mockExecute.mockResolvedValue(makeSummary());

      await request(app)
        .get('/api/audit-logs/summary')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({
        from: undefined,
        to: undefined,
      });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/audit-logs/summary');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/audit-logs/summary')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeSummary());

      const res = await request(app)
        .get('/api/audit-logs/summary')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/audit-logs/summary')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/audit-logs/summary')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
