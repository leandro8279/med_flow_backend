import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeListHospitalizationService', () => ({
  makeListHospitalizationService: vi.fn(() => ({ execute: mockExecute })),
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
const PATIENT_ID = 'c3d4e5f6-a7b8-4012-8cde-123456789012';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeHospitalization(overrides: Record<string, unknown> = {}) {
  return {
    id: HOSPITALIZATION_ID,
    patientId: PATIENT_ID,
    patient: null,
    bedId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    bed: null,
    admittingDoctorId: 'd4e5f6a7-b8c9-4123-9dea-234567890123',
    admittingDoctor: null,
    admittedAt: new Date('2026-01-01'),
    authorizedDays: null,
    insurancePlanId: null,
    insurancePlan: null,
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission: null,
    dischargedAt: null,
    dischargedBy: null,
    dischargeReason: null,
    dischargeCondition: null,
    dailyRate: 0,
    bedTransfers: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hospitalizations', hospitalizationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/hospitalizations', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com dados paginados', async () => {
      const hospitalizations = [makeHospitalization(), makeHospitalization({ id: 'a1b2c3d4-e5f6-7891-abcd-ef1234567891' })];
      mockExecute.mockResolvedValue({ hospitalizations, total: 2 });

      const res = await request(app)
        .get('/api/hospitalizations')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({ total: 2, page: 1, has_next: false });
    });

    it('deve retornar lista vazia quando não há internações', async () => {
      mockExecute.mockResolvedValue({ hospitalizations: [], total: 0 });

      const res = await request(app)
        .get('/api/hospitalizations')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta.total).toBe(0);
    });

    it('deve repassar filtros de status, patientId e paginação ao service', async () => {
      mockExecute.mockResolvedValue({ hospitalizations: [], total: 0 });

      await request(app)
        .get('/api/hospitalizations')
        .query({ status: HospitalizationStatus.ACTIVE, patientId: PATIENT_ID, page: '2', limit: '10' })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HospitalizationStatus.ACTIVE,
          patientId: PATIENT_ID,
          page: 2,
          limit: 10,
        }),
      );
    });

    it('deve usar string vazia como padrão para status e patientId', async () => {
      mockExecute.mockResolvedValue({ hospitalizations: [], total: 0 });

      await request(app)
        .get('/api/hospitalizations')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ status: '', patientId: '' }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue({ hospitalizations: [makeHospitalization()], total: 1 });

      const res = await request(app)
        .get('/api/hospitalizations')
        .set('Authorization', `Bearer ${makeToken()}`);

      const item = res.body.data[0];
      expect(item).toHaveProperty('patient_id');
      expect(item).toHaveProperty('bed_id');
      expect(item).toHaveProperty('admitting_doctor_id');
      expect(item).toHaveProperty('admitted_at');
      expect(item).toHaveProperty('daily_rate');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/hospitalizations');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/hospitalizations')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ hospitalizations: [], total: 0 });
        const res = await request(app)
          .get('/api/hospitalizations')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/hospitalizations')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/hospitalizations')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
