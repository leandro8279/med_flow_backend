import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/appointments/factories/services/makeCancelAppointmentService', () => ({
  makeCancelAppointmentService: vi.fn(() => ({ execute: mockExecute })),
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

function makeBody(overrides: Record<string, unknown> = {}) {
  return { reason: 'Paciente indisposto', addToWaitList: true, ...overrides };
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
    status: AppointmentStatus.CANCELLED,
    type: AppointmentType.REGULAR,
    parentAppointmentId: null,
    parentAppointment: null,
    returnVisits: [],
    reason: null,
    notes: null,
    cancelledAt: new Date(),
    cancelledBy: 'uuid-user-001',
    cancelReason: 'Paciente indisposto',
    rescheduledCount: 0,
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

describe('POST /api/appointments/:id/cancel', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o agendamento cancelado e flag de cancelamento tardio', async () => {
      mockExecute.mockResolvedValue({ appointment: makeAppointment(), isLateCancellation: false });

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('appointment');
      expect(res.body).toHaveProperty('is_late_cancellation');
    });

    it('deve repassar o appointmentId do param, cancelledBy do JWT e dados do body ao service', async () => {
      mockExecute.mockResolvedValue({ appointment: makeAppointment(), isLateCancellation: false });

      await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-doctor-001')}`)
        .send(makeBody({ reason: 'Urgência', addToWaitList: false }));

      expect(mockExecute).toHaveBeenCalledWith({
        appointmentId: APPT_ID,
        cancelledBy: 'uuid-doctor-001',
        reason: 'Urgência',
        addToWaitList: false,
      });
    });

    it('deve usar addToWaitList=true como padrão quando não informado', async () => {
      mockExecute.mockResolvedValue({ appointment: makeAppointment(), isLateCancellation: false });
      const { addToWaitList: _, ...bodyWithoutFlag } = makeBody();

      await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutFlag);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ addToWaitList: true }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ appointment: makeAppointment(), isLateCancellation: false });
        const res = await request(app)
          .post(`/api/appointments/${APPT_ID}/cancel`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(200);
      },
    );

    it.each(['NURSE', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/appointments/${APPT_ID}/cancel`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando o body está vazio', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando o reason tem menos de 3 caracteres', async () => {
      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ reason: 'ab' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'reason' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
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
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ALREADY_CANCELLED', 'Agendamento já cancelado'),
      );

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/appointments/${APPT_ID}/cancel`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
