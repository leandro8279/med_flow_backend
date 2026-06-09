import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeExportPatientService', () => ({
  makeExportPatientService: vi.fn(() => ({ execute: mockExecute })),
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

function makeExportResult(overrides: Record<string, unknown> = {}) {
  return {
    patient_id: PATIENT_ID,
    name: 'João Silva',
    cpf: '12345678901',
    birth_date: '1990-05-20',
    allergies: [],
    chronic_conditions: [],
    appointments: [],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/patients', patientRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/patients/:id/export', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com os dados exportados do paciente', async () => {
      mockExecute.mockResolvedValue(makeExportResult());

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/export`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ patient_id: PATIENT_ID });
    });

    it('deve repassar o patientId, role e userId ao service', async () => {
      mockExecute.mockResolvedValue(makeExportResult());

      await request(app)
        .get(`/api/patients/${PATIENT_ID}/export`)
        .set('Authorization', `Bearer ${makeToken('PATIENT', 'uuid-patient-001')}`);

      expect(mockExecute).toHaveBeenCalledWith({
        patientId: PATIENT_ID,
        role: 'PATIENT',
        userId: 'uuid-patient-001',
      });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/patients/${PATIENT_ID}/export`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PATIENT'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeExportResult());
        const res = await request(app)
          .get(`/api/patients/${PATIENT_ID}/export`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/patients/${PATIENT_ID}/export`)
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
        .get(`/api/patients/${PATIENT_ID}/export`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 403 quando o service lança ForbiddenError', async () => {
      const { ForbiddenError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new ForbiddenError('Acesso negado ao export'));

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/export`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(403);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/export`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
