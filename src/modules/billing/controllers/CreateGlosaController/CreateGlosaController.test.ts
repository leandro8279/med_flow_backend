import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/billing/factories/services/makeCreateGlosaService', () => ({
  makeCreateGlosaService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { billingRouter } from '@/modules/billing/routes/billing.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { GlosaStatus } from '@/modules/billing/entities/Glosa';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const BILL_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const BILL_ITEM_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    reason: 'Procedimento não coberto pelo plano',
    amount: 150.0,
    ...overrides,
  };
}

function makeGlosa(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-glosa-001',
    billId: BILL_ID,
    bill: null,
    billItemId: null,
    reason: 'Procedimento não coberto pelo plano',
    amount: 150.0,
    status: GlosaStatus.PENDING,
    contestedAt: null,
    resolvedAt: null,
    resolution: null,
    contestedBy: null,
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

describe('POST /api/billing/bills/:id/glosas', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a glosa criada', async () => {
      mockExecute.mockResolvedValue(makeGlosa());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: 'uuid-glosa-001',
        status: GlosaStatus.PENDING,
      });
    });

    it('deve repassar billId do param e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeGlosa({ billItemId: BILL_ITEM_ID }));

      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ billItemId: BILL_ITEM_ID }));

      expect(mockExecute).toHaveBeenCalledWith({
        billId: BILL_ID,
        reason: 'Procedimento não coberto pelo plano',
        amount: 150.0,
        billItemId: BILL_ITEM_ID,
      });
    });

    it('deve funcionar sem billItemId (campo opcional)', async () => {
      mockExecute.mockResolvedValue(makeGlosa());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledOnce();
      const [callArgs] = mockExecute.mock.calls[0];
      expect(callArgs).not.toHaveProperty('billItemId', expect.any(String));
    });

    it('deve aceitar amount com valor 0', async () => {
      mockExecute.mockResolvedValue(makeGlosa({ amount: 0 }));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ amount: 0 }));

      expect(res.status).toBe(201);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeGlosa());
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/glosas`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/glosas`)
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
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando reason tem menos de 5 caracteres', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ reason: 'abc' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'reason' })]),
      );
    });

    it('deve retornar 422 quando billItemId não é UUID válido', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ billItemId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'billItemId' })]),
      );
    });

    it('deve retornar 422 quando amount é negativo', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ amount: -1 }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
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
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/glosas`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
