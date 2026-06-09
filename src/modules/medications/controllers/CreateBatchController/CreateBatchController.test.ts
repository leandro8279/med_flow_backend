import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeCreateBatchService', () => ({
  makeCreateBatchService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { medicationRouter } from '@/modules/medications/routes/medication.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const MEDICATION_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const BATCH_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const SUPPLIER_ID = 'c3d4e5f6-a7b8-4012-8cde-123456789012';

function makeToken(role = 'PHARMACIST', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    batchNumber: 'LOTE-2026-001',
    quantity: 100,
    expirationDate: '2027-12-31T00:00:00Z',
    purchasePrice: 2.50,
    ...overrides,
  };
}

function makeBatch(overrides: Record<string, unknown> = {}) {
  return {
    id: BATCH_ID,
    medicationId: MEDICATION_ID,
    medication: null,
    batchNumber: 'LOTE-2026-001',
    supplierId: null,
    supplier: null,
    quantity: 100,
    remainingQuantity: 100,
    manufacturingDate: null,
    expirationDate: new Date('2027-12-31'),
    purchasePrice: 2.50,
    isBlocked: false,
    blockReason: null,
    createdAt: new Date('2026-06-09'),
    dispensationItems: [],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/medications', medicationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/medications/:id/batches', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o lote criado', async () => {
      mockExecute.mockResolvedValue({ batch: makeBatch(), warnings: [] });

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body.batch).toMatchObject({
        batch_number: 'LOTE-2026-001',
        quantity: 100,
        medication_id: MEDICATION_ID,
      });
    });

    it('deve repassar medicationId do param e campos do body ao service', async () => {
      mockExecute.mockResolvedValue({ batch: makeBatch(), warnings: [] });

      await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          medicationId: MEDICATION_ID,
          batchNumber: 'LOTE-2026-001',
          quantity: 100,
          purchasePrice: 2.50,
        }),
      );
    });

    it('deve retornar warnings quando houver alertas', async () => {
      const warnings = [{ code: 'LOW_STOCK', message: 'Estoque abaixo do mínimo' }];
      mockExecute.mockResolvedValue({ batch: makeBatch(), warnings });

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body.warnings).toHaveLength(1);
      expect(res.body.warnings[0]).toMatchObject({ code: 'LOW_STOCK' });
    });

    it('deve aceitar supplierId e manufacturingDate como opcionais', async () => {
      mockExecute.mockResolvedValue({ batch: makeBatch({ supplierId: SUPPLIER_ID }), warnings: [] });

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({
          supplierId: SUPPLIER_ID,
          manufacturingDate: '2026-01-01T00:00:00Z',
        }));

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ supplierId: SUPPLIER_ID }),
      );
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue({ batch: makeBatch(), warnings: [] });

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body.batch).toHaveProperty('medication_id');
      expect(res.body.batch).toHaveProperty('batch_number');
      expect(res.body.batch).toHaveProperty('supplier_id');
      expect(res.body.batch).toHaveProperty('remaining_quantity');
      expect(res.body.batch).toHaveProperty('expiration_date');
      expect(res.body.batch).toHaveProperty('purchase_price');
      expect(res.body.batch).toHaveProperty('is_blocked');
      expect(res.body.batch).toHaveProperty('block_reason');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ batch: makeBatch(), warnings: [] });
        const res = await request(app)
          .post(`/api/medications/${MEDICATION_ID}/batches`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/medications/${MEDICATION_ID}/batches`)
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
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando quantity é menor que 1', async () => {
      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ quantity: 0 }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'quantity' })]),
      );
    });

    it('deve retornar 422 quando expirationDate não é datetime ISO válido', async () => {
      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ expirationDate: '2027-12-31' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando purchasePrice é negativo', async () => {
      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ purchasePrice: -1 }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando supplierId não é UUID válido', async () => {
      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ supplierId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o medicamento não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Medicamento'));

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
