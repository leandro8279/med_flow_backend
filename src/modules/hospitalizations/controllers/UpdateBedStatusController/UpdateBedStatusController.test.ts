import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/hospitalizations/factories/services/makeUpdateBedStatusService', () => ({
  makeUpdateBedStatusService: vi.fn(() => ({ execute: mockExecute })),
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
const BED_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    status: BedStatus.CLEANING,
    ...overrides,
  };
}

function makeBed(overrides: Record<string, unknown> = {}) {
  return {
    id: BED_ID,
    wardId: 'e5f6a7b8-c9d0-4234-8aef-345678901234',
    ward: null,
    number: '101',
    type: BedType.STANDARD,
    status: BedStatus.CLEANING,
    isActive: true,
    hospitalizations: [],
    transfersFrom: [],
    transfersTo: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-06-09'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api', wardRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('PATCH /api/beds/:id/status', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o leito atualizado', async () => {
      mockExecute.mockResolvedValue(makeBed());

      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: BED_ID, status: BedStatus.CLEANING });
    });

    it('deve repassar bedId do param e status do body ao service', async () => {
      mockExecute.mockResolvedValue(makeBed());

      await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ status: BedStatus.MAINTENANCE }));

      expect(mockExecute).toHaveBeenCalledWith({
        bedId: BED_ID,
        status: BedStatus.MAINTENANCE,
      });
    });

    it.each([
      BedStatus.AVAILABLE,
      BedStatus.OCCUPIED,
      BedStatus.CLEANING,
      BedStatus.MAINTENANCE,
      BedStatus.RESERVED,
    ])('deve aceitar status "%s"', async (status) => {
      mockExecute.mockResolvedValue(makeBed({ status }));

      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ status });

      expect(res.status).toBe(200);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeBed());
        const res = await request(app)
          .patch(`/api/beds/${BED_ID}/status`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .patch(`/api/beds/${BED_ID}/status`)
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
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando status tem valor inválido', async () => {
      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ status: 'STATUS_INVALIDO' });
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'status' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o leito não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Leito'));

      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('BED_OCCUPIED', 'Leito está ocupado e não pode ser alterado'),
      );

      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('BED_OCCUPIED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/beds/${BED_ID}/status`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
