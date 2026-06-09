import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/notifications/factories/services/makeUpsertNotificationPreferenceService', () => ({
  makeUpsertNotificationPreferenceService: vi.fn(() => ({ execute: mockExecute })),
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

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    type: NotificationType.GENERAL,
    channel: NotificationChannel.IN_APP,
    isEnabled: true,
    ...overrides,
  };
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

describe('PATCH /api/notifications/preferences/:type', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a preferência criada ou atualizada', async () => {
      mockExecute.mockResolvedValue(makePreference());

      const res = await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: 'uuid-pref-001' });
    });

    it('deve chamar o service com o userId do JWT e os campos do body', async () => {
      mockExecute.mockResolvedValue(makePreference());

      await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken('PATIENT', 'uuid-user-001')}`)
        .send(makeBody({ type: NotificationType.GENERAL, channel: NotificationChannel.IN_APP, isEnabled: true }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uuid-user-001',
          type: NotificationType.GENERAL,
          channel: NotificationChannel.IN_APP,
          isEnabled: true,
        }),
      );
    });

    it('deve usar o userId do token, não o userId do body', async () => {
      mockExecute.mockResolvedValue(makePreference());

      await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken('PATIENT', 'uuid-user-token')}`)
        .send({ ...makeBody(), userId: 'uuid-user-body' });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-token' }),
      );
    });

    it('deve converter as chaves da resposta para snake_case', async () => {
      mockExecute.mockResolvedValue(makePreference());

      const res = await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('is_enabled');
      expect(res.body).toHaveProperty('user_id');
      expect(res.body).not.toHaveProperty('isEnabled');
    });

    it.each([
      [NotificationType.APPOINTMENT_REMINDER, NotificationChannel.EMAIL, true],
      [NotificationType.EXAM_CRITICAL, NotificationChannel.SMS, false],
      [NotificationType.MEDICATION_LOW_STOCK, NotificationChannel.IN_APP, true],
    ] as const)(
      'deve repassar type=%s, channel=%s, isEnabled=%s ao service',
      async (type, channel, isEnabled) => {
        mockExecute.mockResolvedValue(makePreference({ type, channel, isEnabled }));

        await request(app)
          .patch(`/api/notifications/preferences/${type}`)
          .set('Authorization', `Bearer ${makeToken()}`)
          .send({ type, channel, isEnabled });

        expect(mockExecute).toHaveBeenCalledWith(
          expect.objectContaining({ type, channel, isEnabled }),
        );
      },
    );

    it('deve chamar o service exatamente uma vez', async () => {
      mockExecute.mockResolvedValue(makePreference());

      await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledTimes(1);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .send(makeBody());

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', 'Bearer token-invalido')
        .send(makeBody());

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PATIENT', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makePreference());

        const res = await request(app)
          .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());

        expect(res.status).toBe(200);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('INVALID_COMBINATION', 'Combinação inválida de tipo e canal'),
      );

      const res = await request(app)
        .patch(`/api/notifications/preferences/${NotificationType.GENERAL}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('INVALID_COMBINATION');
    });
  });
});
