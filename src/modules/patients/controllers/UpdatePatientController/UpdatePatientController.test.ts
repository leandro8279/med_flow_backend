import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeUpdatePatientService', () => ({
  makeUpdatePatientService: vi.fn(() => ({ execute: mockExecute })),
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
  return { name: 'João Silva Atualizado', ...overrides };
}

function makePatient(overrides: Record<string, unknown> = {}) {
  return {
    id: PATIENT_ID,
    medicalRecordNumber: 'MRN-0001',
    userId: null,
    name: 'João Silva Atualizado',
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

describe('PATCH /api/patients/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o paciente atualizado', async () => {
      mockExecute.mockResolvedValue(makePatient());

      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: PATIENT_ID, name: 'João Silva Atualizado' });
    });

    it('deve repassar o id do param, userId do JWT e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makePatient());

      await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-doctor-001')}`)
        .send(makeBody({ phone: '11999990000' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          id: PATIENT_ID,
          userId: 'uuid-doctor-001',
          name: 'João Silva Atualizado',
          phone: '11999990000',
        }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makePatient());
        const res = await request(app)
          .patch(`/api/patients/${PATIENT_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(200);
      },
    );

    it.each(['NURSE', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .patch(`/api/patients/${PATIENT_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando name tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ name: 'A' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
      );
    });

    it('deve retornar 422 quando email é inválido', async () => {
      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ email: 'nao-e-email' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando bloodType é inválido', async () => {
      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ bloodType: 'Z+' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'A' });
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o paciente não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Paciente'));

      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/patients/${PATIENT_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
