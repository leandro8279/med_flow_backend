import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock(
  '@/modules/medications/factories/services/makeListMedicationInteractionByMedicationIdService',
  () => ({
    makeListMedicationInteractionByMedicationIdService: vi.fn(() => ({ execute: mockExecute })),
  }),
);

// ── Imports ───────────────────────────────────────────────────────────────────
import { medicationRouter } from '@/modules/medications/routes/medication.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { InteractionSeverity } from '@/modules/medications/entities/MedicationInteraction';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const MEDICATION_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const MEDICATION2_ID = 'e5f6a7b8-c9d0-4234-8aef-345678901234';

function makeToken(role = 'PHARMACIST', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeInteraction(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    medication1Id: MEDICATION_ID,
    medication1: null,
    medication2Id: MEDICATION2_ID,
    medication2: null,
    severity: InteractionSeverity.MODERATE,
    description: 'Pode aumentar o risco de sangramento gastrointestinal.',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/medications', medicationRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/medications/:id/interactions', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de interações', async () => {
      mockExecute.mockResolvedValue([makeInteraction(), makeInteraction({ id: 'c3d4e5f6-a7b8-4012-8cde-123456789012', severity: InteractionSeverity.SEVERE })]);

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('deve retornar array vazio quando não há interações', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve repassar medicationId do param ao service', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get(`/api/medications/${MEDICATION_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ medicationId: MEDICATION_ID });
    });

    it('deve serializar campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeInteraction()]);

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('medication1_id');
      expect(res.body[0]).toHaveProperty('medication2_id');
      expect(res.body[0]).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/medications/${MEDICATION_ID}/interactions`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST', 'DOCTOR'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue([]);
        const res = await request(app)
          .get(`/api/medications/${MEDICATION_ID}/interactions`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/medications/${MEDICATION_ID}/interactions`)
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
        .get(`/api/medications/${MEDICATION_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/medications/${MEDICATION_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
