import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeAddChronicConditionPatientService', () => ({
  makeAddChronicConditionPatientService: vi.fn(() => ({ execute: mockExecute })),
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
    condition: 'Diabetes Tipo 2',
    ...overrides,
  };
}

function makeChronicCondition(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-condition-001',
    patientId: PATIENT_ID,
    condition: 'Diabetes Tipo 2',
    cid10: null,
    isAlert: true,
    diagnosedAt: null,
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/patients', patientRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/patients/:id/chronic-conditions', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a condição crônica criada', async () => {
      mockExecute.mockResolvedValue(makeChronicCondition());

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'uuid-condition-001', patient_id: PATIENT_ID });
    });

    it('deve repassar o patientId do param e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeChronicCondition());

      await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ cid10: 'E11', diagnosedAt: '2020-01-15' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: PATIENT_ID,
          condition: 'Diabetes Tipo 2',
          cid10: 'E11',
          diagnosedAt: '2020-01-15',
        }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeChronicCondition());
        const res = await request(app)
          .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando o body está vazio', async () => {
      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('deve retornar 422 quando condition tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ condition: 'A' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'condition' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o paciente não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Paciente'));

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/patients/${PATIENT_ID}/chronic-conditions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
