import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/notifications/factories/services/makeListNotificationPreferencesService', () => ({
  makeListNotificationPreferencesService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { notificationRouter } from '@/modules/notifications/routes/notification.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import {
  NotificationChannel,
  NotificationType,
} from '@/modules/notifications/entities/Notification';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'PATIENT', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makePreference(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-pref-001',
    userId: 'uuid-user-001',
    user: null,
    type: NotificationType.GENERAL,
    channel: NotificationChannel.IN_APP,
    isEnabled: true,
    createdAt: new Date('2026-06-08T09:00:00.000Z'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/notifications/preferences', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de preferências', async () => {
      mockExecute.mockResolvedValue([makePreference(), makePreference({ id: 'uuid-pref-002', type: NotificationType.EXAM_RESULT })]);

      const res = await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('deve retornar array vazio quando não há preferências', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve chamar o service com o userId extraído do JWT', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-user-xyz')}`);

      expect(mockExecute).toHaveBeenCalledWith({ userId: 'uuid-user-xyz' });
    });

    it('deve converter as chaves da resposta para snake_case', async () => {
      mockExecute.mockResolvedValue([makePreference()]);

      const res = await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('is_enabled');
      expect(res.body[0]).toHaveProperty('user_id');
      expect(res.body[0]).toHaveProperty('created_at');
      expect(res.body[0]).not.toHaveProperty('isEnabled');
    });

    it('deve chamar o service exatamente uma vez', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledTimes(1);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/notifications/preferences');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', 'Bearer token-invalido');

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue([]);

        const res = await request(app)
          .get('/api/notifications/preferences')
          .set('Authorization', `Bearer ${makeToken(role)}`);

        expect(res.status).toBe(200);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
