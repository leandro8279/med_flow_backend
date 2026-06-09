import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeCreateWardService', () => ({
  makeCreateWardService: vi.fn(() => ({ execute: mockExecute })),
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

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Enfermaria Cirúrgica',
    type: WardType.SURGICAL,
    ...overrides,
  };
}

function makeWard(overrides: Record<string, unknown> = {}) {
  return {
    id: 'e5f6a7b8-c9d0-4234-8aef-345678901234',
    name: 'Enfermaria Cirúrgica',
    type: WardType.SURGICAL,
    floor: null,
    building: null,
    isActive: true,
    beds: [],
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api', wardRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/wards', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a ala criada', async () => {
      mockExecute.mockResolvedValue(makeWard());

      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Enfermaria Cirúrgica', type: WardType.SURGICAL });
    });

    it('deve repassar todos os campos ao service', async () => {
      mockExecute.mockResolvedValue(makeWard({ floor: 3, building: 'Bloco B' }));

      await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ floor: 3, building: 'Bloco B' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Enfermaria Cirúrgica',
          type: WardType.SURGICAL,
          floor: 3,
          building: 'Bloco B',
        }),
      );
    });

    it('deve aceitar floor e building como campos opcionais', async () => {
      mockExecute.mockResolvedValue(makeWard());

      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeWard());

      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/wards').send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeWard());
      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());
      expect(res.status).toBe(201);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/wards')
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
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando name tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ name: 'A' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
      );
    });

    it('deve retornar 422 quando type tem valor inválido', async () => {
      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: 'INVALID_TYPE' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/wards')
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
        new BusinessRuleError('WARD_ALREADY_EXISTS', 'Ala já cadastrada'),
      );

      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('WARD_ALREADY_EXISTS');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/wards')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
