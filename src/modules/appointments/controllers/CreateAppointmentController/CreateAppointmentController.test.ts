import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/appointments/factories/services/makeCreateAppointmentService', () => ({
  makeCreateAppointmentService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    patientId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    doctorId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    scheduledAt: '2026-08-01T10:00:00.000Z',
    durationMinutes: 30,
    type: AppointmentType.REGULAR,
    ...overrides,
  };
}

function makeAppointment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-appt-001',
    patientId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    patient: null,
    doctorId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    doctor: null,
    scheduledAt: new Date('2026-08-01T10:00:00.000Z'),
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

describe('POST /api/appointments', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o agendamento criado', async () => {
      mockExecute.mockResolvedValue(makeAppointment());

      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'uuid-appt-001' });
    });

    it('deve repassar o Idempotency-Key do header ao service', async () => {
      mockExecute.mockResolvedValue(makeAppointment({ idempotencyKey: 'key-abc' }));

      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .set('Idempotency-Key', 'key-abc')
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ idempotencyKey: 'key-abc' }),
      );
    });

    it('deve repassar os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeAppointment());

      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ reason: 'Consulta de rotina' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          doctorId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          reason: 'Consulta de rotina',
        }),
      );
    });

    it('deve usar durationMinutes padrão (30) quando não informado', async () => {
      mockExecute.mockResolvedValue(makeAppointment());
      const { durationMinutes: _, ...bodyWithoutDuration } = makeBody();

      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutDuration);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ durationMinutes: 30 }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/appointments').send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeAppointment());
        const res = await request(app)
          .post('/api/appointments')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['NURSE', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/appointments')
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
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('deve retornar 422 quando patientId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ patientId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'patientId' })]),
      );
    });

    it('deve retornar 422 quando scheduledAt não é datetime ISO válido', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ scheduledAt: 'data-invalida' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'scheduledAt' })]),
      );
    });

    it('deve retornar 422 quando durationMinutes está abaixo do mínimo (15)', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ durationMinutes: 5 }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando type é inválido', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: 'INVALID_TYPE' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o service lança NotFoundError', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Paciente'));

      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('SLOT_NOT_AVAILABLE', 'Horário indisponível'),
      );

      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('SLOT_NOT_AVAILABLE');
    });

    it('deve retornar 409 quando o service lança ConflictError (idempotência)', async () => {
      const { ConflictError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new ConflictError('DUPLICATE_REQUEST', 'Requisição duplicada'));

      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(409);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
