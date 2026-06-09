import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medical-records/factories/services/makeGetMedicalRecordByPatientIdService', () => ({
  makeGetMedicalRecordByPatientIdService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { medicalRecordRouter } from '@/modules/medical-records/routes/medical-record.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const PATIENT_ID = 'c3d4e5f6-a7b8-4012-8cde-123456789012';

function makeToken(role = 'DOCTOR', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeMedicalRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    patientId: PATIENT_ID,
    patient: null,
    entries: [],
    prescriptions: [],
    examOrders: [],
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/medical-records', medicalRecordRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/medical-records/patient/:patientId', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o prontuário do paciente', async () => {
      mockExecute.mockResolvedValue(makeMedicalRecord());

      const res = await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ patient_id: PATIENT_ID });
    });

    it('deve repassar patientId do param e role do JWT ao service', async () => {
      mockExecute.mockResolvedValue(makeMedicalRecord());

      await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken('NURSE')}`);

      expect(mockExecute).toHaveBeenCalledWith({ patientId: PATIENT_ID, role: 'NURSE' });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeMedicalRecord());

      const res = await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('patient_id');
      expect(res.body).toHaveProperty('created_at');
    });

    it('deve retornar resultado parcial quando o service filtra campos por role', async () => {
      mockExecute.mockResolvedValue({ id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', patientId: PATIENT_ID });

      const res = await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken('NURSE')}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('patient_id');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/medical-records/patient/${PATIENT_ID}`);
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeMedicalRecord());
        const res = await request(app)
          .get(`/api/medical-records/patient/${PATIENT_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/medical-records/patient/${PATIENT_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o prontuário não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Prontuário'));

      const res = await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/medical-records/patient/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
