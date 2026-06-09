import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeAnonymizePatientService', () => ({
  makeAnonymizePatientService: vi.fn(() => ({ execute: mockExecute })),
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

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    reason: 'Solicitação do titular conforme LGPD',
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/patients', patientRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/patients/:id/anonymize', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a mensagem de sucesso', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/anonymize`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        message: 'Dados pessoais anonimizados com sucesso',
        patient_id: PATIENT_ID,
      });
    });

    it('deve repassar o patientId do param, userId do JWT e reason ao service', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .post(`/api/patients/${PATIENT_ID}/anonymize`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', 'uuid-admin-001')}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith({
        patientId: PATIENT_ID,
        userId: 'uuid-admin-001',
        reason: 'Solicitação do titular conforme LGPD',
      });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/anonymize`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir role "ADMIN"', async () => {
      mockExecute.mockResolvedValue(undefined);
      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/anonymize`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());
      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/patients/${PATIENT_ID}/anonymize`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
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
        .post(`/api/patients/${PATIENT_ID}/anonymize`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/anonymize`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
