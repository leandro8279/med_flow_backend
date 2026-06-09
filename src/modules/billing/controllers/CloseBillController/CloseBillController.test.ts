import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/billing/factories/services/makeCloseBillService', () => ({
  makeCloseBillService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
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
    status: BillStatus.CLOSED,
    totalAmount: 500.0,
    discountAmount: 0,
    discountApprovedBy: null,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: null,
    closedAt: new Date('2026-06-08'),
    items: [],
    glosas: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-06-08'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/billing', billingRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/billing/bills/:id/close', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a conta fechada', async () => {
      mockExecute.mockResolvedValue(makeBill());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/close`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: BILL_ID, status: BillStatus.CLOSED });
    });

    it('deve repassar o billId do param ao service', async () => {
      mockExecute.mockResolvedValue(makeBill());

      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/close`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ billId: BILL_ID });
    });

    it('não requer body para fechar a conta', async () => {
      mockExecute.mockResolvedValue(makeBill());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/close`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(200);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post(`/api/billing/bills/${BILL_ID}/close`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeBill());
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/close`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/close`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a conta não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Conta'));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/close`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BILL_ALREADY_CLOSED', 'Conta já está fechada'),
      );

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/close`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BILL_ALREADY_CLOSED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/close`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
