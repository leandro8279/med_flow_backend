import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeListMedicationStockAlertsService', () => ({
  makeListMedicationStockAlertsService: vi.fn(() => ({ execute: mockExecute })),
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
    remainingQuantity: 10,
    manufacturingDate: null,
    expirationDate: new Date('2026-07-01'),
    purchasePrice: 2.50,
    isBlocked: false,
    blockReason: null,
    createdAt: new Date('2026-01-01'),
    dispensationItems: [],
    ...overrides,
  };
}

function makeMedication(overrides: Record<string, unknown> = {}) {
  return {
    id: MEDICATION_ID,
    name: 'Amoxicilina 500mg',
    genericName: null,
    activeIngredient: null,
    concentration: null,
    pharmaceuticalForm: null,
    manufacturer: null,
    anvisa: null,
    isControlled: false,
    controlledClass: null,
    isActive: true,
    minStock: 50,
    currentStock: 5,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeAlerts(overrides: Record<string, unknown> = {}) {
  return {
    blocked: [],
    expiring: [],
    lowStock: [],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/medications', medicationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/medications/stock/alerts', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com os alertas de estoque', async () => {
      mockExecute.mockResolvedValue(makeAlerts({
        lowStock: [makeMedication()],
        expiring: [makeBatch()],
      }));

      const res = await request(app)
        .get('/api/medications/stock/alerts')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('blocked');
      expect(res.body).toHaveProperty('expiring');
      expect(res.body).toHaveProperty('low_stock');
    });

    it('deve retornar listas vazias quando não há alertas', async () => {
      mockExecute.mockResolvedValue(makeAlerts());

      const res = await request(app)
        .get('/api/medications/stock/alerts')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.blocked).toEqual([]);
      expect(res.body.expiring).toEqual([]);
      expect(res.body.low_stock).toEqual([]);
    });

    it('deve chamar o service sem parâmetros', async () => {
      mockExecute.mockResolvedValue(makeAlerts());

      await request(app)
        .get('/api/medications/stock/alerts')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith();
    });

    it('deve serializar lotes em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeAlerts({ blocked: [makeBatch({ isBlocked: true, blockReason: 'Contaminado' })] }));

      const res = await request(app)
        .get('/api/medications/stock/alerts')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body.blocked[0]).toHaveProperty('medication_id');
      expect(res.body.blocked[0]).toHaveProperty('batch_number');
      expect(res.body.blocked[0]).toHaveProperty('is_blocked');
      expect(res.body.blocked[0]).toHaveProperty('block_reason');
      expect(res.body.blocked[0]).toHaveProperty('expiration_date');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/medications/stock/alerts');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeAlerts());
        const res = await request(app)
          .get('/api/medications/stock/alerts')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/medications/stock/alerts')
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
        .get('/api/medications/stock/alerts')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
