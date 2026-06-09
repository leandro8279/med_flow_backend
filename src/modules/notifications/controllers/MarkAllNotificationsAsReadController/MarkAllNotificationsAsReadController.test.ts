import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/notifications/factories/services/makeMarkAllNotificationsAsReadService', () => ({
  makeMarkAllNotificationsAsReadService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { notificationRouter } from '@/modules/notifications/routes/notification.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'PATIENT', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('PATCH /api/notifications/read-all', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 204 sem corpo', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(204);
      expect(res.body).toEqual({});
    });

    it('deve chamar o service com o userId extraído do JWT', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${makeToken('ADMIN', 'uuid-user-abc')}`);

      expect(mockExecute).toHaveBeenCalledWith({ userId: 'uuid-user-abc' });
    });

    it('deve chamar o service exatamente uma vez', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledTimes(1);
    });

    it('deve retornar 204 independentemente do resultado do service', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(204);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).patch('/api/notifications/read-all');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', 'Bearer token-invalido');

      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token expirado', async () => {
      const expired = jwt.sign({ sub: 'uuid-001', name: 'User', role: 'PATIENT' }, JWT_SECRET, {
        expiresIn: -1,
      });

      const res = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${expired}`);

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(undefined);

        const res = await request(app)
          .patch('/api/notifications/read-all')
          .set('Authorization', `Bearer ${makeToken(role)}`);

        expect(res.status).toBe(204);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
