import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/appointments/factories/services/makeListAppointmentService', () => ({
  makeListAppointmentService: vi.fn(() => ({ execute: mockExecute })),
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

function makeAppointment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-appt-001',
    patientId: 'uuid-patient-001',
    patient: null,
    doctorId: 'uuid-doctor-001',
    doctor: null,
    scheduledAt: new Date('2026-07-01T10:00:00.000Z'),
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

describe('GET /api/appointments', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com dados paginados', async () => {
      const appointments = [makeAppointment(), makeAppointment({ id: 'uuid-appt-002' })];
      mockExecute.mockResolvedValue({ appointments, total: 2 });

      const res = await request(app)
        .get('/api/appointments')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({
        total: 2,
        page: 1,
        has_next: false,
        has_prev: false,
        total_pages: 1,
      });
    });

    it('deve retornar lista vazia com meta correto quando não há agendamentos', async () => {
      mockExecute.mockResolvedValue({ appointments: [], total: 0 });

      const res = await request(app)
        .get('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta.total).toBe(0);
    });

    it('deve repassar role e userId do JWT ao service', async () => {
      mockExecute.mockResolvedValue({ appointments: [], total: 0 });

      await request(app)
        .get('/api/appointments')
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-doctor-001')}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'DOCTOR', userId: 'uuid-doctor-001' }),
      );
    });

    it('deve repassar filtros de query ao service', async () => {
      mockExecute.mockResolvedValue({ appointments: [], total: 0 });

      const doctorId = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

      await request(app)
        .get('/api/appointments')
        .query({ status: 'CONFIRMED', doctorId, page: '2', limit: '5' })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AppointmentStatus.CONFIRMED,
          doctorId,
          page: 2,
          limit: 5,
        }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/appointments');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/appointments')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ appointments: [], total: 0 });
        const res = await request(app)
          .get('/api/appointments')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );
  });

  // ── Validação de query ────────────────────────────────────────────────────
  describe('validação de query', () => {
    it('deve retornar 422 para status inválido', async () => {
      const res = await request(app)
        .get('/api/appointments')
        .query({ status: 'INVALID_STATUS' })
        .set('Authorization', `Bearer ${makeToken()}`);
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 para doctorId com formato inválido (não é UUID)', async () => {
      const res = await request(app)
        .get('/api/appointments')
        .query({ doctorId: 'nao-e-um-uuid' })
        .set('Authorization', `Bearer ${makeToken()}`);
      expect(res.status).toBe(422);
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/appointments')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
