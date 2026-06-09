import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/billing/factories/services/makeApplyDiscountService', () => ({
  makeApplyDiscountService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { billingRouter } from '@/modules/billing/routes/billing.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { BillStatus } from '@/modules/billing/entities/Bill';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const BILL_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const USER_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

function makeToken(role = 'FINANCIAL', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBill(overrides: Record<string, unknown> = {}) {
  return {
    id: BILL_ID,
    patientId: 'uuid-patient-001',
    patient: null,
    hospitalizationId: null,
    hospitalization: null,
    insurancePlanId: null,
    insurancePlan: null,
    status: BillStatus.OPEN,
    totalAmount: 500.0,
    discountAmount: 50.0,
    discountApprovedBy: USER_ID,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: null,
    closedAt: null,
    items: [],
    glosas: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/billing', billingRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/billing/bills/:id/discount', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a conta atualizada com desconto', async () => {
      mockExecute.mockResolvedValue(makeBill());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken('FINANCIAL')}`)
        .send({ discountAmount: 50.0 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: BILL_ID, discount_amount: 50.0 });
    });

    it('deve repassar billId, userId do JWT e discountAmount ao service', async () => {
      mockExecute.mockResolvedValue(makeBill());

      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken('FINANCIAL', USER_ID)}`)
        .send({ discountAmount: 75.5 });

      expect(mockExecute).toHaveBeenCalledWith({
        billId: BILL_ID,
        userId: USER_ID,
        discountAmount: 75.5,
      });
    });

    it('deve aceitar desconto com valor 0', async () => {
      mockExecute.mockResolvedValue(makeBill({ discountAmount: 0 }));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ discountAmount: 0 });

      expect(res.status).toBe(200);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .send({ discountAmount: 50 });
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role FINANCIAL', async () => {
      mockExecute.mockResolvedValue(makeBill());
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken('FINANCIAL')}`)
        .send({ discountAmount: 50 });
      expect(res.status).toBe(200);
    });

    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST'] as const)(
      'deve retornar 403 para role "%s" (incluso ADMIN)',
      async (role) => {
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/discount`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ discountAmount: 50 });
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando discountAmount está ausente', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando discountAmount é negativo', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ discountAmount: -10 });
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'discountAmount' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a conta não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Conta'));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ discountAmount: 50 });

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('DISCOUNT_EXCEEDS_TOTAL', 'Desconto maior que o total'),
      );

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ discountAmount: 50 });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('DISCOUNT_EXCEEDS_TOTAL');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/discount`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ discountAmount: 50 });

      expect(res.status).toBe(500);
    });
  });
});
