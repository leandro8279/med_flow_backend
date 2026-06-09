import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeAverstayHospitalizationService', () => ({
  makeAverstayHospitalizationService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeAverstayResult(overrides: Record<string, unknown> = {}) {
  return {
    meta: { total: 2 },
    hospitalizations: [
      {
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        patientId: 'c3d4e5f6-a7b8-4012-8cde-123456789012',
        patient: null,
        bedId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
        bed: null,
        admittingDoctorId: 'd4e5f6a7-b8c9-4123-9dea-234567890123',
        admittingDoctor: null,
        admittedAt: new Date('2026-01-01'),
        authorizedDays: 5,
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
        elapsedDays: 8,
        daysOver: 3,
      },
    ],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hospitalizations', hospitalizationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/hospitalizations/AverstayHospitalization', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com as internações em averstay', async () => {
      mockExecute.mockResolvedValue(makeAverstayResult());

      const res = await request(app)
        .get('/api/hospitalizations/AverstayHospitalization')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.meta).toMatchObject({ total: 2 });
      expect(res.body.hospitalizations).toHaveLength(1);
    });

    it('deve retornar hospitalizations com elapsedDays e daysOver', async () => {
      mockExecute.mockResolvedValue(makeAverstayResult());

      const res = await request(app)
        .get('/api/hospitalizations/AverstayHospitalization')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body.hospitalizations[0]).toHaveProperty('elapsed_days', 8);
      expect(res.body.hospitalizations[0]).toHaveProperty('days_over', 3);
    });

    it('deve retornar lista vazia quando não há averstays', async () => {
      mockExecute.mockResolvedValue({ meta: { total: 0 }, hospitalizations: [] });

      const res = await request(app)
        .get('/api/hospitalizations/AverstayHospitalization')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.hospitalizations).toEqual([]);
    });

    it('deve chamar o service sem parâmetros', async () => {
      mockExecute.mockResolvedValue({ meta: { total: 0 }, hospitalizations: [] });

      await request(app)
        .get('/api/hospitalizations/AverstayHospitalization')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith();
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/hospitalizations/AverstayHospitalization');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ meta: { total: 0 }, hospitalizations: [] });
        const res = await request(app)
          .get('/api/hospitalizations/AverstayHospitalization')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/hospitalizations/AverstayHospitalization')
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
        .get('/api/hospitalizations/AverstayHospitalization')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
