import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeListMedicationService', () => ({
  makeListMedicationService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeMedication(overrides: Record<string, unknown> = {}) {
  return {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    name: 'Amoxicilina 500mg',
    genericName: 'Amoxicilina',
    activeIngredient: 'Amoxicilina tri-hidratada',
    concentration: '500mg',
    pharmaceuticalForm: 'Cápsula',
    manufacturer: 'EMS',
    anvisa: '1234567890123',
    isControlled: false,
    controlledClass: null,
    isActive: true,
    minStock: 10,
    currentStock: 50,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    batches: [],
    prescriptionItems: [],
    interactions1: [],
    interactions2: [],
    dispensations: [],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/medications', medicationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/medications', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com dados paginados', async () => {
      mockExecute.mockResolvedValue({ medications: [makeMedication()], total: 1 });

      const res = await request(app)
        .get('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta).toMatchObject({ total: 1, page: 1 });
    });

    it('deve retornar lista vazia quando não há medicamentos', async () => {
      mockExecute.mockResolvedValue({ medications: [], total: 0 });

      const res = await request(app)
        .get('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });

    it('deve repassar filtros search, isControlled e paginação ao service', async () => {
      mockExecute.mockResolvedValue({ medications: [], total: 0 });

      await request(app)
        .get('/api/medications')
        .query({ search: 'Amox', isControlled: 'true', page: '2', limit: '5' })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Amox', isControlled: true, page: 2, limit: 5 }),
      );
    });

    it('deve usar defaults quando filtros não são informados', async () => {
      mockExecute.mockResolvedValue({ medications: [], total: 0 });

      await request(app)
        .get('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ search: '', page: 1 }),
      );
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue({ medications: [makeMedication()], total: 1 });

      const res = await request(app)
        .get('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`);

      const item = res.body.data[0];
      expect(item).toHaveProperty('generic_name');
      expect(item).toHaveProperty('active_ingredient');
      expect(item).toHaveProperty('pharmaceutical_form');
      expect(item).toHaveProperty('is_controlled');
      expect(item).toHaveProperty('is_active');
      expect(item).toHaveProperty('min_stock');
      expect(item).toHaveProperty('current_stock');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/medications');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ medications: [], total: 0 });
        const res = await request(app)
          .get('/api/medications')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/medications')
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
        .get('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
