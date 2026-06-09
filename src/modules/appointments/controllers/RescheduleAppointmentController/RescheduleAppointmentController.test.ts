import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/appointments/factories/services/makeRescheduleAppointmentService', () => ({
  makeRescheduleAppointmentService: vi.fn(() => ({ execute: mockExecute })),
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
const NEW_APPT_ID = 'd4e5f6a7-b8c9-0123-defa-234567890123';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return { scheduledAt: '2026-09-01T14:00:00.000Z', ...overrides };
}

function makeAppointment(id = APPT_ID, overrides: Record<string, unknown> = {}) {
  return {
    id,
    patientId: 'uuid-patient-001',
    patient: null,
    doctorId: 'uuid-doctor-001',
    doctor: null,
    scheduledAt: new Date('2026-09-01T14:00:00.000Z'),
    durationMinutes: 30,
    status: AppointmentStatus.SCHEDULED,
    type: AppointmentType.REGULAR,
    parentAppointmentId: null,
    parentAppointment: null,
    returnVisits: [],
    reason: null,
    notes: null,
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
    rescheduledCount: 1,
    confirmedAt: null,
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

describe('POST /api/appointments/:id/reschedule', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o agendamento original e o novo reagendado', async () => {
      mockExecute.mockResolvedValue({
        original: makeAppointment(APPT_ID, { status: AppointmentStatus.CANCELLED }),
        rescheduled: makeAppointment(NEW_APPT_ID),
      });

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('original');
      expect(res.body).toHaveProperty('rescheduled');
    });

    it('deve repassar appointmentId, rescheduledBy do JWT e campos do body ao service', async () => {
      mockExecute.mockResolvedValue({
        original: makeAppointment(APPT_ID),
        rescheduled: makeAppointment(NEW_APPT_ID),
      });

      await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-doctor-001')}`)
        .send(makeBody({ durationMinutes: 45, reason: 'Conflito de agenda' }));

      expect(mockExecute).toHaveBeenCalledWith({
        appointmentId: APPT_ID,
        rescheduledBy: 'uuid-doctor-001',
        scheduledAt: '2026-09-01T14:00:00.000Z',
        durationMinutes: 45,
        reason: 'Conflito de agenda',
      });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({
          original: makeAppointment(APPT_ID),
          rescheduled: makeAppointment(NEW_APPT_ID),
        });
        const res = await request(app)
          .post(`/api/appointments/${APPT_ID}/reschedule`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['NURSE', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/appointments/${APPT_ID}/reschedule`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando scheduledAt está ausente', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'scheduledAt' })]),
      );
    });

    it('deve retornar 422 quando scheduledAt não é ISO datetime', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ scheduledAt: 'amanhã' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando durationMinutes está fora do intervalo', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ durationMinutes: 300 }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o agendamento não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Agendamento'));

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('MAX_RESCHEDULE_EXCEEDED', 'Limite de reagendamentos atingido'),
      );

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('MAX_RESCHEDULE_EXCEEDED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/reschedule`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
