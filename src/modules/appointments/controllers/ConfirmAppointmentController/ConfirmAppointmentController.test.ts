import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/appointments/factories/services/makeConfirmAppointmentService', () => ({
  makeConfirmAppointmentService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { appointmentRouter } from '@/modules/appointments/routes/appointment.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const APPT_ID = 'c3d4e5f6-a7b8-9012-cdef-123456789012';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeAppointment(overrides: Record<string, unknown> = {}) {
  return {
    id: APPT_ID,
    patientId: 'uuid-patient-001',
    patient: null,
    doctorId: 'uuid-doctor-001',
    doctor: null,
    scheduledAt: new Date('2026-07-01T10:00:00.000Z'),
    durationMinutes: 30,
    status: AppointmentStatus.CONFIRMED,
    type: AppointmentType.REGULAR,
    parentAppointmentId: null,
    parentAppointment: null,
    returnVisits: [],
    reason: null,
    notes: null,
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
    rescheduledCount: 0,
    confirmedAt: new Date(),
    idempotencyKey: null,
    waitListEntries: [],
    appointmentNotifications: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/appointments', appointmentRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/appointments/:id/confirm', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o agendamento confirmado', async () => {
      mockExecute.mockResolvedValue(makeAppointment());

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: APPT_ID, status: AppointmentStatus.CONFIRMED });
    });

    it('deve repassar o appointmentId do param ao service', async () => {
      mockExecute.mockResolvedValue(makeAppointment());

      await request(app)
        .post(`/api/appointments/${APPT_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ appointmentId: APPT_ID });
    });

    it('não requer body para confirmar', async () => {
      mockExecute.mockResolvedValue(makeAppointment());

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(200);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post(`/api/appointments/${APPT_ID}/confirm`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'RECEPTIONIST', 'PATIENT'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeAppointment());
        const res = await request(app)
          .post(`/api/appointments/${APPT_ID}/confirm`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/appointments/${APPT_ID}/confirm`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o agendamento não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Agendamento'));

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ALREADY_CONFIRMED', 'Agendamento já confirmado'),
      );

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ALREADY_CONFIRMED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/confirm`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
