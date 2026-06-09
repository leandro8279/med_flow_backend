import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeBlockMedicationBatchService', () => ({
  makeBlockMedicationBatchService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'PHARMACIST', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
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
    remainingQuantity: 80,
    manufacturingDate: null,
    expirationDate: new Date('2027-12-31'),
    purchasePrice: 2.50,
    isBlocked: true,
    blockReason: 'Contaminação detectada',
    createdAt: new Date('2026-01-01'),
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

describe('POST /api/medications/:id/batches/:batchId/block', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o lote bloqueado', async () => {
      mockExecute.mockResolvedValue(makeBatch());

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ reason: 'Contaminação detectada' });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: BATCH_ID,
        is_blocked: true,
        block_reason: 'Contaminação detectada',
      });
    });

    it('deve repassar medicationId, batchId e reason ao service', async () => {
      mockExecute.mockResolvedValue(makeBatch());

      await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ reason: 'Prazo de validade adulterado' });

      expect(mockExecute).toHaveBeenCalledWith({
        medicationId: MEDICATION_ID,
        batchId: BATCH_ID,
        reason: 'Prazo de validade adulterado',
      });
    });

    it('deve aceitar body vazio (reason opcional no nível da rota)', async () => {
      mockExecute.mockResolvedValue(makeBatch({ blockReason: null }));

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(200);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ medicationId: MEDICATION_ID, batchId: BATCH_ID }),
      );
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeBatch());

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ reason: 'Contaminação detectada' });

      expect(res.body).toHaveProperty('medication_id');
      expect(res.body).toHaveProperty('batch_number');
      expect(res.body).toHaveProperty('is_blocked');
      expect(res.body).toHaveProperty('block_reason');
      expect(res.body).toHaveProperty('expiration_date');
      expect(res.body).toHaveProperty('purchase_price');
      expect(res.body).toHaveProperty('remaining_quantity');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .send({ reason: 'Teste' });
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeBatch());
        const res = await request(app)
          .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ reason: 'Teste' });
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ reason: 'Teste' });
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o lote não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Lote'));

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ reason: 'Contaminação' });

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BATCH_ALREADY_BLOCKED', 'Lote já está bloqueado'),
      );

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ reason: 'Contaminação' });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BATCH_ALREADY_BLOCKED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/medications/${MEDICATION_ID}/batches/${BATCH_ID}/block`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ reason: 'Contaminação' });

      expect(res.status).toBe(500);
    });
  });
});
