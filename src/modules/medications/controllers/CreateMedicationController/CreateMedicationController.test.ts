import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medications/factories/services/makeCreateMedicationService', () => ({
  makeCreateMedicationService: vi.fn(() => ({ execute: mockExecute })),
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

function makeToken(role = 'PHARMACIST', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Amoxicilina 500mg',
    ...overrides,
  };
}

function makeMedication(overrides: Record<string, unknown> = {}) {
  return {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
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
    minStock: 0,
    currentStock: 0,
    createdAt: new Date('2026-06-09'),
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

describe('POST /api/medications', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o medicamento criado', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Amoxicilina 500mg', is_active: true });
    });

    it('deve repassar todos os campos ao service', async () => {
      mockExecute.mockResolvedValue(makeMedication({ isControlled: true, controlledClass: 'C1' }));

      await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({
          genericName: 'Amoxicilina',
          activeIngredient: 'Amoxicilina tri-hidratada',
          concentration: '500mg',
          pharmaceuticalForm: 'Cápsula',
          manufacturer: 'EMS',
          anvisa: '1234567890123',
          isControlled: true,
          controlledClass: 'C1',
          minStock: 20,
        }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Amoxicilina 500mg',
          isControlled: true,
          controlledClass: 'C1',
          minStock: 20,
        }),
      );
    });

    it('deve usar isControlled=false e minStock=0 como padrões', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ isControlled: false, minStock: 0 }),
      );
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeMedication());

      const res = await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('generic_name');
      expect(res.body).toHaveProperty('active_ingredient');
      expect(res.body).toHaveProperty('pharmaceutical_form');
      expect(res.body).toHaveProperty('is_controlled');
      expect(res.body).toHaveProperty('controlled_class');
      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('min_stock');
      expect(res.body).toHaveProperty('current_stock');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/medications').send(makeBody());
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
          .post('/api/medications')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/medications')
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
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando name tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ name: 'A' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
      );
    });

    it('deve retornar 422 quando minStock é negativo', async () => {
      const res = await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ minStock: -1 }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('MEDICATION_ALREADY_EXISTS', 'Medicamento já cadastrado'),
      );

      const res = await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('MEDICATION_ALREADY_EXISTS');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
