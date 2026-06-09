import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeListWardService', () => ({
  makeListWardService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { wardRouter } from '@/modules/hospitalizations/routes/ward.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { WardType } from '@/modules/hospitalizations/entities/Ward';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeWard(overrides: Record<string, unknown> = {}) {
  return {
    id: 'e5f6a7b8-c9d0-4234-8aef-345678901234',
    name: 'Enfermaria Geral A',
    type: WardType.GENERAL,
    floor: 1,
    building: null,
    isActive: true,
    beds: [],
    createdAt: new Date('2026-01-01'),
    bedSummary: {
      total: 10,
      available: 5,
      occupied: 3,
      cleaning: 1,
      maintenance: 1,
    },
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api', wardRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/wards', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de alas', async () => {
      const wards = [makeWard(), makeWard({ id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', name: 'UTI Adulto' })];
      mockExecute.mockResolvedValue(wards);

      const res = await request(app)
        .get('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ name: 'Enfermaria Geral A', type: WardType.GENERAL });
    });

    it('deve retornar array vazio quando não há alas', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve incluir o bedSummary na resposta', async () => {
      mockExecute.mockResolvedValue([makeWard()]);

      const res = await request(app)
        .get('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('bed_summary');
      expect(res.body[0].bed_summary).toMatchObject({
        total: 10,
        available: 5,
        occupied: 3,
      });
    });

    it('deve chamar o service sem parâmetros', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith();
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeWard()]);

      const res = await request(app)
        .get('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('is_active');
      expect(res.body[0]).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/wards');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue([]);
        const res = await request(app)
          .get('/api/wards')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['PHARMACIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/wards')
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
        .get('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
