import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/billing/factories/services/makeAddBillItemService', () => ({
  makeAddBillItemService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { billingRouter } from '@/modules/billing/routes/billing.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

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

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    description: 'Consulta médica',
    quantity: 1,
    unitPrice: 250.0,
    ...overrides,
  };
}

function makeBillItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-item-001',
    billId: BILL_ID,
    bill: null,
    description: 'Consulta médica',
    tussCode: null,
    cbhpmCode: null,
    quantity: 1,
    unitPrice: 250.0,
    totalPrice: 250.0,
    isGlossed: false,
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

describe('POST /api/billing/bills/:id/items', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o item criado', async () => {
      mockExecute.mockResolvedValue(makeBillItem());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'uuid-item-001', description: 'Consulta médica' });
    });

    it('deve repassar billId do param e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeBillItem());

      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ tussCode: '10101012', cbhpmCode: '1.01.01.01-1' }));

      expect(mockExecute).toHaveBeenCalledWith({
        billId: BILL_ID,
        description: 'Consulta médica',
        quantity: 1,
        unitPrice: 250.0,
        tussCode: '10101012',
        cbhpmCode: '1.01.01.01-1',
      });
    });

    it('deve usar quantity=1 como padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makeBillItem());
      const { quantity: _, ...bodyWithoutQuantity } = makeBody();

      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutQuantity);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ quantity: 1 }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeBillItem());

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('bill_id');
      expect(res.body).toHaveProperty('unit_price');
      expect(res.body).toHaveProperty('total_price');
      expect(res.body).toHaveProperty('is_glossed');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'FINANCIAL'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeBillItem());
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/items`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'PHARMACIST'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/billing/bills/${BILL_ID}/items`)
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
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando description tem menos de 3 caracteres', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ description: 'ab' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'description' })]),
      );
    });

    it('deve retornar 422 quando unitPrice está ausente', async () => {
      const { unitPrice: _, ...bodyWithoutPrice } = makeBody();
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutPrice);
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando quantity é menor que 1', async () => {
      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ quantity: 0 }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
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
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BILL_CLOSED', 'Conta já fechada'),
      );

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BILL_CLOSED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/billing/bills/${BILL_ID}/items`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
