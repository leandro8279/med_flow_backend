import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeAddAdmitService', () => ({
  makeAddAdmitService: vi.fn(() => ({ execute: mockExecute })),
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
const PATIENT_ID = 'c3d4e5f6-a7b8-4012-8cde-123456789012';
const BED_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const DOCTOR_ID = 'd4e5f6a7-b8c9-4123-9dea-234567890123';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    patientId: PATIENT_ID,
    bedId: BED_ID,
    admittingDoctorId: DOCTOR_ID,
    dailyRate: 350.0,
    ...overrides,
  };
}

function makeHospitalization(overrides: Record<string, unknown> = {}) {
  return {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    patientId: PATIENT_ID,
    patient: null,
    bedId: BED_ID,
    bed: null,
    admittingDoctorId: DOCTOR_ID,
    admittingDoctor: null,
    admittedAt: new Date('2026-06-01'),
    authorizedDays: null,
    insurancePlanId: null,
    insurancePlan: null,
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission: null,
    dischargedAt: null,
    dischargedBy: null,
    dischargeReason: null,
    dischargeCondition: null,
    dailyRate: 350.0,
    bedTransfers: [],
    createdAt: new Date('2026-06-01'),
    updatedAt: new Date('2026-06-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hospitalizations', hospitalizationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/hospitalizations/admit', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a internação criada', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        status: HospitalizationStatus.ACTIVE,
        patient_id: PATIENT_ID,
        bed_id: BED_ID,
      });
    });

    it('deve repassar todos os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ diagnosisAtAdmission: 'Pneumonia', authorizedDays: 5 }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: PATIENT_ID,
          bedId: BED_ID,
          admittingDoctorId: DOCTOR_ID,
          dailyRate: 350.0,
          diagnosisAtAdmission: 'Pneumonia',
          authorizedDays: 5,
        }),
      );
    });

    it('deve usar dailyRate=0 como padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makeHospitalization({ dailyRate: 0 }));
      const { dailyRate: _, ...bodyWithoutRate } = makeBody();

      await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutRate);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ dailyRate: 0 }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('patient_id');
      expect(res.body).toHaveProperty('bed_id');
      expect(res.body).toHaveProperty('admitting_doctor_id');
      expect(res.body).toHaveProperty('admitted_at');
      expect(res.body).toHaveProperty('daily_rate');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/hospitalizations/admit').send(makeBody());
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
          .post('/api/hospitalizations/admit')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/hospitalizations/admit')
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
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando patientId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ patientId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'patientId' })]),
      );
    });

    it('deve retornar 422 quando bedId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ bedId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando admittingDoctorId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ admittingDoctorId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o leito não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Leito'));

      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BED_NOT_AVAILABLE', 'Leito indisponível'),
      );

      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BED_NOT_AVAILABLE');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/hospitalizations/admit')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
