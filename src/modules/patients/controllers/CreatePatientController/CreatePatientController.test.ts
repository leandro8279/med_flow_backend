import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeCreatePatientService', () => ({
  makeCreatePatientService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    name: 'João Silva',
    cpf: '12345678901',
    birthDate: '1990-05-20',
    gender: 'MALE',
    ...overrides,
  };
}

function makePatient(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-patient-001',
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

describe('POST /api/patients', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o paciente criado', async () => {
      mockExecute.mockResolvedValue(makePatient());

      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'uuid-patient-001' });
    });

    it('deve repassar os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makePatient());

      await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken('ADMIN', 'uuid-user-001')}`)
        .send(makeBody({ phone: '11999990000', email: 'joao@email.com' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'João Silva',
          cpf: '12345678901',
          gender: 'MALE',
          phone: '11999990000',
          email: 'joao@email.com',
          userId: 'uuid-user-001',
        }),
      );
    });

    it('deve repassar o userId do JWT ao service', async () => {
      mockExecute.mockResolvedValue(makePatient());

      await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken('RECEPTIONIST', 'uuid-recep-001')}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-recep-001' }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/patients').send(makeBody());
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', 'Bearer token-invalido')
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
          .post('/api/patients')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['NURSE', 'PATIENT', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/patients')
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
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('deve retornar 422 quando o name tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ name: 'A' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
      );
    });

    it('deve retornar 422 quando o gender é inválido', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ gender: 'INVALID' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando birthDate não está no formato correto', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ birthDate: '20-05-1990' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando email é inválido', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ email: 'nao-e-email' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 409 quando o service lança ConflictError (CPF duplicado)', async () => {
      const { ConflictError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new ConflictError('DUPLICATE_CPF', 'CPF já cadastrado'));

      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_CPF');
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new BusinessRuleError('INVALID_CPF', 'CPF inválido'));

      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('INVALID_CPF');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
