import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeGetMedicationByIdService', () => ({
  makeGetMedicationByIdService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'PHARMACIST', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeMedication(overrides: Record<string, unknown> = {}) {
  return {
    id: MEDICATION_ID,
    name: 'Amoxicilina 500mg',
    genericName: 'Amoxicilina',
    activeIngredient: null,
    concentration: '500mg',
    pharmaceuticalForm: 'Cápsula',
    manufacturer: 'EMS',
    anvisa: null,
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

describe('GET /api/medications/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o medicamento', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: MEDICATION_ID, name: 'Amoxicilina 500mg' });
    });

    it('deve repassar medicationId do param ao service', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      await request(app)
        .get(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ medicationId: MEDICATION_ID });
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('generic_name');
      expect(res.body).toHaveProperty('is_controlled');
      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('min_stock');
      expect(res.body).toHaveProperty('current_stock');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/medications/${MEDICATION_ID}`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeMedication());
        const res = await request(app)
          .get(`/api/medications/${MEDICATION_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/medications/${MEDICATION_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o medicamento não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Medicamento'));

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
