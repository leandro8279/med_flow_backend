import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/suppliers/factories/services/makeUpdateSupplierService', () => ({
  makeUpdateSupplierService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { suppliersRouter } from '@/modules/suppliers/routes/supplier.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { NotFoundError } from '@/shared/errors/AppError';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const SUPPLIER_ID = 'uuid-supplier-001';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeSupplier(overrides: Record<string, unknown> = {}) {
  return {
    id: SUPPLIER_ID,
    name: 'Fornecedor Atualizado',
    cnpj: '12345678000195',
    phone: '11888888888',
    email: 'novo@fornecedor.com',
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

describe('PATCH /api/suppliers/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o fornecedor atualizado', async () => {
      mockExecute.mockResolvedValue(makeSupplier());

      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Fornecedor Atualizado' });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Fornecedor Atualizado' });
    });

    it('deve repassar o id e os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeSupplier());

      await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Fornecedor Atualizado', phone: '11888888888' });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          id: SUPPLIER_ID,
          name: 'Fornecedor Atualizado',
          phone: '11888888888',
        }),
      );
    });

    it('deve aceitar body parcial (apenas email)', async () => {
      mockExecute.mockResolvedValue(makeSupplier({ email: 'novo@fornecedor.com' }));

      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ email: 'novo@fornecedor.com' });

      expect(res.status).toBe(200);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ id: SUPPLIER_ID, email: 'novo@fornecedor.com' }),
      );
    });

  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando name é muito curto (< 2 chars)', async () => {
      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'X' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando cnpj é muito curto (< 14 chars)', async () => {
      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ cnpj: '123' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando email é inválido', async () => {
      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ email: 'nao-e-email' });

      expect(res.status).toBe(422);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .send({ name: 'X' });
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', 'Bearer token-invalido')
        .send({ name: 'Valido Dois' });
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
          .patch(`/api/suppliers/${SUPPLIER_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ name: 'Fornecedor Atualizado' });
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .patch(`/api/suppliers/${SUPPLIER_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ name: 'Fornecedor Atualizado' });
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando fornecedor não existe', async () => {
      mockExecute.mockRejectedValue(
        new NotFoundError('SUPPLIER'),
      );

      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Qualquer Nome' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('SUPPLIER_NOT_FOUND');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/suppliers/${SUPPLIER_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Qualquer Nome' });

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
