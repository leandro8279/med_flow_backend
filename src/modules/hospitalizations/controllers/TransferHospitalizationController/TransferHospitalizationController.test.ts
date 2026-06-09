import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeTransferHospitalizationService', () => ({
  makeTransferHospitalizationService: vi.fn(() => ({ execute: mockExecute })),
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
const TO_BED_ID = 'e5f6a7b8-c9d0-4234-8aef-345678901234';
const USER_ID = 'f6a7b8c9-d0e1-4345-9bfa-456789012345';

function makeToken(role = 'ADMIN', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    toBedId: TO_BED_ID,
    reason: 'Necessidade de leito de UTI',
    ...overrides,
  };
}

function makeHospitalization(overrides: Record<string, unknown> = {}) {
  return {
    id: HOSPITALIZATION_ID,
    patientId: 'c3d4e5f6-a7b8-4012-8cde-123456789012',
    patient: null,
    bedId: TO_BED_ID,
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

describe('POST /api/hospitalizations/:id/transfer', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a internação transferida', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: HOSPITALIZATION_ID, bed_id: TO_BED_ID });
    });

    it('deve repassar hospitalizationId, userId do JWT, toBedId e reason ao service', async () => {
      mockExecute.mockResolvedValue(makeHospitalization());

      await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', USER_ID)}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith({
        hospitalizationId: HOSPITALIZATION_ID,
        userId: USER_ID,
        toBedId: TO_BED_ID,
        reason: 'Necessidade de leito de UTI',
      });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeHospitalization());
        const res = await request(app)
          .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(200);
      },
    );

    it.each(['PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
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
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando toBedId não é UUID válido', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ toBedId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'toBedId' })]),
      );
    });

    it('deve retornar 422 quando reason tem menos de 3 caracteres', async () => {
      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ reason: 'ab' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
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
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BED_NOT_AVAILABLE', 'Leito de destino indisponível'),
      );

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BED_NOT_AVAILABLE');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/hospitalizations/${HOSPITALIZATION_ID}/transfer`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
