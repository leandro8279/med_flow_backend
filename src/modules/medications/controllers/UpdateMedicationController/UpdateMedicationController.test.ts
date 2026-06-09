import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeUpdateMedicationService', () => ({
  makeUpdateMedicationService: vi.fn(() => ({ execute: mockExecute })),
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
    name: 'Amoxicilina 750mg',
    genericName: null,
    activeIngredient: null,
    concentration: '750mg',
    pharmaceuticalForm: null,
    manufacturer: null,
    anvisa: null,
    isControlled: false,
    controlledClass: null,
    isActive: true,
    minStock: 20,
    currentStock: 50,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-06-09'),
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

describe('PATCH /api/medications/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o medicamento atualizado', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Amoxicilina 750mg', minStock: 20 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: MEDICATION_ID, name: 'Amoxicilina 750mg' });
    });

    it('deve repassar id do param e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Amoxicilina 750mg', minStock: 20 });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ id: MEDICATION_ID, name: 'Amoxicilina 750mg', minStock: 20 }),
      );
    });

    it('deve aceitar body vazio (todos os campos são opcionais)', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(200);
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Amoxicilina 750mg' });

      expect(res.body).toHaveProperty('is_controlled');
      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('min_stock');
      expect(res.body).toHaveProperty('updated_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .send({ name: 'Novo Nome' });
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeMedication());
        const res = await request(app)
          .patch(`/api/medications/${MEDICATION_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ name: 'Novo Nome' });
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .patch(`/api/medications/${MEDICATION_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ name: 'Novo Nome' });
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando name tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'A' });
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
      );
    });

    it('deve retornar 422 quando minStock é negativo', async () => {
      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ minStock: -5 });
      expect(res.status).toBe(422);
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o medicamento não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Medicamento'));

      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Novo Nome' });

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/medications/${MEDICATION_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Novo Nome' });

      expect(res.status).toBe(500);
    });
  });
});
