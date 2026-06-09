import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/notifications/factories/services/makeConfirmNotificationService', () => ({
  makeConfirmNotificationService: vi.fn(() => ({ execute: mockExecute })),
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
const NOTIF_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

function makeToken(role = 'PATIENT', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeNotification(overrides: Record<string, unknown> = {}) {
  return {
    id: NOTIF_ID,
    userId: 'uuid-user-001',
    user: null,
    patientId: null,
    patient: null,
    type: NotificationType.APPOINTMENT_CONFIRMATION,
    priority: NotificationPriority.NORMAL,
    title: 'Consulta confirmada',
    message: 'Sua consulta foi confirmada.',
    channel: NotificationChannel.IN_APP,
    status: NotificationStatus.READ,
    readAt: new Date('2026-06-08T10:00:00.000Z'),
    confirmedAt: new Date('2026-06-08T10:05:00.000Z'),
    scheduledFor: null,
    sentAt: null,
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

describe('POST /api/notifications/:id/confirm', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a notificação confirmada', async () => {
      mockExecute.mockResolvedValue(makeNotification());

      const res = await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: NOTIF_ID });
    });

    it('deve chamar o service com o id extraído do param', async () => {
      mockExecute.mockResolvedValue(makeNotification());

      await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ id: NOTIF_ID });
    });

    it('deve retornar a notificação com confirmedAt preenchido', async () => {
      mockExecute.mockResolvedValue(
        makeNotification({ confirmedAt: new Date('2026-06-08T10:05:00.000Z') }),
      );

      const res = await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body.confirmed_at).toBeTruthy();
    });

    it('deve converter as chaves da resposta para snake_case', async () => {
      mockExecute.mockResolvedValue(makeNotification());

      const res = await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('confirmed_at');
      expect(res.body).toHaveProperty('created_at');
      expect(res.body).not.toHaveProperty('confirmedAt');
    });

    it('deve chamar o service exatamente uma vez', async () => {
      mockExecute.mockResolvedValue(makeNotification());

      await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledTimes(1);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post(`/api/notifications/${NOTIF_ID}/confirm`);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', 'Bearer token-invalido');

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PATIENT', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeNotification());

        const res = await request(app)
          .post(`/api/notifications/${NOTIF_ID}/confirm`)
          .set('Authorization', `Bearer ${makeToken(role)}`);

        expect(res.status).toBe(200);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a notificação não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Notificação'));

      const res = await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/notifications/${NOTIF_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
