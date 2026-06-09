import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeCreateBedService', () => ({
  makeCreateBedService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { wardRouter } from '@/modules/hospitalizations/routes/ward.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const WARD_ID = 'e5f6a7b8-c9d0-4234-8aef-345678901234';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

// createBedSchema exige wardId no body; o controller sobrescreve com o param
function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    wardId: WARD_ID,
    number: '101',
    ...overrides,
  };
}

function makeBed(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    wardId: WARD_ID,
    ward: null,
    number: '101',
    type: BedType.STANDARD,
    status: BedStatus.AVAILABLE,
    isActive: true,
    hospitalizations: [],
    transfersFrom: [],
    transfersTo: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api', wardRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/wards/:id/beds', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o leito criado', async () => {
      mockExecute.mockResolvedValue(makeBed());

      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ number: '101', type: BedType.STANDARD });
    });

    it('deve usar wardId do param (não do body) para chamar o service', async () => {
      mockExecute.mockResolvedValue(makeBed());

      await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ wardId: WARD_ID }),
      );
    });

    it('deve usar STANDARD como type padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makeBed());
      const { type: _, ...bodyWithoutType } = makeBody();

      await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutType);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ type: BedType.STANDARD }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeBed());

      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('ward_id');
      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeBed());
      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());
      expect(res.status).toBe(201);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/wards/${WARD_ID}/beds`)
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
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando wardId do body não é UUID válido', async () => {
      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ wardId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando number está ausente', async () => {
      const { number: _, ...bodyWithoutNumber } = makeBody();
      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutNumber);
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando type tem valor inválido', async () => {
      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: 'INVALID_TYPE' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a ala não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Ala'));

      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BED_NUMBER_EXISTS', 'Número de leito já existe na ala'),
      );

      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BED_NUMBER_EXISTS');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/wards/${WARD_ID}/beds`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
