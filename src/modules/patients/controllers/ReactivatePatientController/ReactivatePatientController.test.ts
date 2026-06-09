import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeReactivatePatientService', () => ({
  makeReactivatePatientService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { patientRouter } from '@/modules/patients/routes/patient.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const PATIENT_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makePatient(overrides: Record<string, unknown> = {}) {
  return {
    id: PATIENT_ID,
    medicalRecordNumber: 'MRN-0001',
    userId: null,
    name: 'João Silva',
    cpf: '12345678901',
    birthDate: new Date('1990-05-20'),
    gender: 'MALE',
    phone: null,
    email: null,
    address: null,
    bloodType: null,
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/patients', patientRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/patients/:id/reactivate', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o paciente reativado', async () => {
      mockExecute.mockResolvedValue(makePatient({ isActive: true }));

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/reactivate`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: PATIENT_ID });
    });

    it('deve repassar o id do param ao service', async () => {
      mockExecute.mockResolvedValue(makePatient());

      await request(app)
        .post(`/api/patients/${PATIENT_ID}/reactivate`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ id: PATIENT_ID });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post(`/api/patients/${PATIENT_ID}/reactivate`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir role "ADMIN"', async () => {
      mockExecute.mockResolvedValue(makePatient());
      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/reactivate`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);
      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/patients/${PATIENT_ID}/reactivate`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o paciente não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Paciente'));

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/reactivate`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('PATIENT_ALREADY_ACTIVE', 'Paciente já está ativo'),
      );

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/reactivate`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('PATIENT_ALREADY_ACTIVE');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/reactivate`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
