import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/billing/factories/services/makeListBillService', () => ({
  makeListBillService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBill(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-bill-001',
    patientId: 'uuid-patient-001',
    patient: null,
    hospitalizationId: null,
    hospitalization: null,
    insurancePlanId: null,
    insurancePlan: null,
    status: BillStatus.OPEN,
    totalAmount: 500.0,
    discountAmount: 0,
    discountApprovedBy: null,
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

describe('GET /api/billing/bills', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com dados paginados', async () => {
      const bills = [makeBill(), makeBill({ id: 'uuid-bill-002' })];
      mockExecute.mockResolvedValue({ bills, total: 2 });

      const res = await request(app)
        .get('/api/billing/bills')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({
        total: 2,
        page: 1,
        has_next: false,
        has_prev: false,
        total_pages: 1,
      });
    });

    it('deve retornar lista vazia quando não há contas', async () => {
      mockExecute.mockResolvedValue({ bills: [], total: 0 });

      const res = await request(app)
        .get('/api/billing/bills')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta.total).toBe(0);
    });

    it('deve repassar parâmetros de paginação e filtros ao service', async () => {
      mockExecute.mockResolvedValue({ bills: [], total: 0 });

      await request(app)
        .get('/api/billing/bills')
        .query({ page: '2', limit: '5', status: BillStatus.OPEN, patientId: 'uuid-pat-001' })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 2,
          limit: 5,
          status: BillStatus.OPEN,
          patientId: 'uuid-pat-001',
        }),
      );
    });

    it('deve usar string vazia como padrão para status e patientId quando não fornecidos', async () => {
      mockExecute.mockResolvedValue({ bills: [], total: 0 });

      await request(app)
        .get('/api/billing/bills')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ status: '', patientId: '' }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/billing/bills');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/billing/bills')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ bills: [], total: 0 });
        const res = await request(app)
          .get('/api/billing/bills')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/billing/bills')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/billing/bills')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
