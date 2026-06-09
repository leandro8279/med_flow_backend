import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/billing/factories/services/makeListInsurancePlanService', () => ({
  makeListInsurancePlanService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { billingRouter } from '@/modules/billing/routes/billing.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { InsurancePlanType } from '@/modules/billing/entities/InsurancePlan';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeInsurancePlan(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-plan-001',
    name: 'Plano Saúde Básico',
    ansCode: '123456',
    type: InsurancePlanType.PRIVATE,
    contractNumber: 'CONT-001',
    isActive: true,
    waitingPeriods: [],
    hospitalizations: [],
    bills: [],
    coverages: [],
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/billing', billingRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/billing/ListInsurancePlan', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de planos de saúde', async () => {
      const plans = [
        makeInsurancePlan(),
        makeInsurancePlan({ id: 'uuid-plan-002', name: 'Plano Premium' }),
      ];
      mockExecute.mockResolvedValue(plans);

      const res = await request(app)
        .get('/api/billing/ListInsurancePlan')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ id: 'uuid-plan-001', name: 'Plano Saúde Básico' });
    });

    it('deve retornar array vazio quando não há planos cadastrados', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/billing/ListInsurancePlan')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve chamar o service sem parâmetros', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/billing/ListInsurancePlan')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith();
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeInsurancePlan()]);

      const res = await request(app)
        .get('/api/billing/ListInsurancePlan')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('ans_code');
      expect(res.body[0]).toHaveProperty('contract_number');
      expect(res.body[0]).toHaveProperty('is_active');
      expect(res.body[0]).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/billing/ListInsurancePlan');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/billing/ListInsurancePlan')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'FINANCIAL', 'RECEPTIONIST', 'PATIENT'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue([]);
        const res = await request(app)
          .get('/api/billing/ListInsurancePlan')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/billing/ListInsurancePlan')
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
        .get('/api/billing/ListInsurancePlan')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
