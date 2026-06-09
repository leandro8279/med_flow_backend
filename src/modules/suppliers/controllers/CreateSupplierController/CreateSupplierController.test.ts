import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/suppliers/factories/services/makeCreateSupplierService', () => ({
  makeCreateSupplierService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { suppliersRouter } from '@/modules/suppliers/routes/supplier.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { ConflictError } from '@/shared/errors/AppError';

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
    name: 'Fornecedor Teste',
    cnpj: '12.345.678/0001-95',
    phone: '11999999999',
    email: 'contato@fornecedor.com',
    ...overrides,
  };
}

function makeSupplier(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-supplier-001',
    name: 'Fornecedor Teste',
    cnpj: '12345678000195',
    phone: '11999999999',
    email: 'contato@fornecedor.com',
    address: null,
    isActive: true,
    batches: [],
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/suppliers', suppliersRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/suppliers', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o fornecedor criado', async () => {
      mockExecute.mockResolvedValue(makeSupplier());

      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Fornecedor Teste' });
    });

    it('deve repassar os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeSupplier());

      await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Fornecedor Teste',
          cnpj: '12.345.678/0001-95',
          phone: '11999999999',
          email: 'contato@fornecedor.com',
        }),
      );
    });

    it('deve criar fornecedor sem campos opcionais', async () => {
      mockExecute.mockResolvedValue(makeSupplier({ phone: null, email: null }));

      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Fornecedor Mínimo', cnpj: '12.345.678/0001-95' });

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Fornecedor Mínimo' }),
      );
    });

  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando name está ausente', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ name: undefined }));

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando name é muito curto (< 2 chars)', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ name: 'A' }));

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando cnpj está ausente', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ cnpj: undefined }));

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando cnpj é muito curto (< 14 chars)', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ cnpj: '1234567' }));

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando email é inválido', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ email: 'nao-e-email' }));

      expect(res.status).toBe(422);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/suppliers').send(makeBody());
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', 'Bearer token-invalido')
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeSupplier());
        const res = await request(app)
          .post('/api/suppliers')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/suppliers')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 409 quando CNPJ já está cadastrado', async () => {
      mockExecute.mockRejectedValue(
        new ConflictError('SUPPLIER_CNPJ_CONFLICT', 'Já existe fornecedor com este CNPJ'),
      );

      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SUPPLIER_CNPJ_CONFLICT');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
