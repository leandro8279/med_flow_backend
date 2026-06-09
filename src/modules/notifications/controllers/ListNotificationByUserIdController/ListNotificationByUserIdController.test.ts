import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/notifications/factories/services/makeListNotificationByUserIdService', () => ({
  makeListNotificationByUserIdService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { notificationRouter } from '@/modules/notifications/routes/notification.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import {
  NotificationChannel,
  NotificationPriority,
  NotificationStatus,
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

function makeNotification(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-notif-001',
    userId: 'uuid-user-001',
    user: null,
    patientId: null,
    patient: null,
    type: NotificationType.GENERAL,
    priority: NotificationPriority.NORMAL,
    title: 'Nova notificação',
    message: 'Mensagem de teste',
    channel: NotificationChannel.IN_APP,
    status: NotificationStatus.PENDING,
    readAt: null,
    confirmedAt: null,
    scheduledFor: null,
    sentAt: null,
    createdAt: new Date('2026-06-08T09:00:00.000Z'),
    ...overrides,
  };
}

function makeServiceResult(overrides: Record<string, unknown> = {}) {
  return {
    notifications: [makeNotification()],
    meta: { unreadCount: 1 },
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/notifications', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de notificações e o meta', async () => {
      mockExecute.mockResolvedValue(makeServiceResult());

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.notifications).toHaveLength(1);
      expect(res.body.meta).toMatchObject({ unread_count: 1 });
    });

    it('deve retornar lista vazia quando não há notificações', async () => {
      mockExecute.mockResolvedValue({ notifications: [], meta: { unreadCount: 0 } });

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.notifications).toHaveLength(0);
      expect(res.body.meta.unread_count).toBe(0);
    });

    it('deve chamar o service com o userId extraído do JWT', async () => {
      mockExecute.mockResolvedValue(makeServiceResult());

      await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-user-abc')}`);

      expect(mockExecute).toHaveBeenCalledWith({ userId: 'uuid-user-abc' });
    });

    it('deve converter as chaves da resposta para snake_case', async () => {
      mockExecute.mockResolvedValue(makeServiceResult());

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body.meta).toHaveProperty('unread_count');
      expect(res.body.meta).not.toHaveProperty('unreadCount');
    });

    it('deve chamar o service exatamente uma vez', async () => {
      mockExecute.mockResolvedValue(makeServiceResult());

      await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledTimes(1);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/notifications');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', 'Bearer token-invalido');

      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token expirado', async () => {
      const expired = jwt.sign({ sub: 'uuid-001', name: 'User', role: 'PATIENT' }, JWT_SECRET, {
        expiresIn: -1,
      });

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${expired}`);

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeServiceResult());

        const res = await request(app)
          .get('/api/notifications')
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
        .get('/api/notifications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
