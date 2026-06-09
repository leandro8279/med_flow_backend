import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock(
  '@/modules/pharmacies/factories/services/makeListMedicationInteractionByMedicationIdService',
  () => ({
    makeListMedicationInteractionByMedicationIdService: vi.fn(() => ({ execute: mockExecute })),
  }),
);

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { pharmacyRouter } from '@/modules/pharmacies/routes/pharmacy.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const MED_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeInteraction(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-interaction-001',
    medicationAId: MED_ID,
    medicationBId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    severity: 'MODERATE',
    description: 'Potencializa efeito anticoagulante',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/pharmacy', pharmacyRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/pharmacy/medications/:id/interactions', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com as interações do medicamento', async () => {
      const interactions = [makeInteraction(), makeInteraction({ id: 'uuid-interaction-002' })];
      mockExecute.mockResolvedValue(interactions);

      const res = await request(app)
        .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken('PHARMACIST')}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('deve retornar lista vazia quando não há interações', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve repassar o id do param ao service', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ id: MED_ID });
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/pharmacy/medications/${MED_ID}/interactions`);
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
          .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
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
        .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/pharmacy/medications/${MED_ID}/interactions`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
