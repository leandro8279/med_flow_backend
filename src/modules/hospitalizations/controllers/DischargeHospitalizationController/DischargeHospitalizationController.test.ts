import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeDischargeHospitalizationService', () => ({
  makeDischargeHospitalizationService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { hospitalizationRouter } from '@/modules/hospitalizations/routes/hospitalization.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const HOSPITALIZATION_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const USER_ID = 'f6a7b8c9-d0e1-4345-9bfa-456789012345';

function makeToken(role = 'ADMIN', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    dischargeReason: 'Melhora clínica satisfatória',
    dischargeCondition: 'Estável',
    ...overrides,
  };
}

function makeHospitalization(overrides: Record<string, unknown> = {}) {
  return {
    id: HOSPITALIZATION_ID,
    patientId: 'c3d4e5f6-a7b8-4012-8cde-123456789012',
    patient: null,
    bedId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    bed: null,
    admittingDoctorId: 'd4e5f6a7-b8c9-4123-9dea-234567890123',
    admittingDoctor: null,
    admittedAt: new Date('2026-01-01'),
    authorizedDays: null,
    insurancePlanId: null,
    insurancePlan: null,
    status: HospitalizationStatus.DISCHARGED,
    diagnosisAtAdmission: null,
    dischargedAt: new Date('2026-06-09'),
    dischargedBy: USER_ID,
    dischargeReason: 'Melhora clínica satisfatória',
    dischargeCondition: 'Estável',
    dailyRate: 0,
    bedTransfers: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-06-09'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hospitalizations', hospitalizationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/hospitalizations/:id/discharge', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a internação finalizada', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: HospitalizationStatus.DISCHARGED });
    });

    it('deve repassar hospitalizationId do param, userId do JWT e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', USER_ID)}`)
        .send(makeBody({ notes: 'Paciente orientado sobre cuidados pós-alta' }));

      expect(mockExecute).toHaveBeenCalledWith({
        hospitalizationId: HOSPITALIZATION_ID,
        userId: USER_ID,
        dischargeReason: 'Melhora clínica satisfatória',
        dischargeCondition: 'Estável',
        notes: 'Paciente orientado sobre cuidados pós-alta',
      });
    });

    it('deve aceitar notes como campo opcional', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(200);
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('discharged_at');
      expect(res.body).toHaveProperty('discharged_by');
      expect(res.body).toHaveProperty('discharge_reason');
      expect(res.body).toHaveProperty('discharge_condition');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeHospitalization());
        const res = await request(app)
          .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(200);
      },
    );

    it.each(['NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando body está vazio', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando dischargeReason tem menos de 3 caracteres', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ dischargeReason: 'ab' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'dischargeReason' })]),
      );
    });

    it('deve retornar 422 quando dischargeCondition tem menos de 3 caracteres', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ dischargeCondition: 'ab' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a internação não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Internação'));

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ALREADY_DISCHARGED', 'Internação já encerrada'),
      );

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ALREADY_DISCHARGED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/discharge`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
