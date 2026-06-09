import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/pharmacies/factories/services/makeReturnDispensedMedicationService', () => ({
  makeReturnDispensedMedicationService: vi.fn(() => ({ execute: mockExecute })),
}));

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

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    dispensationId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    reason: 'Paciente não compareceu para retirada',
    quantity: 1,
    destination: 'RESTOCK',
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/pharmacy', pharmacyRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/pharmacy/returns', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com mensagem de sucesso e destination', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken('PHARMACIST')}`)
        .send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        message: 'Devolução registrada com sucesso',
        destination: 'RESTOCK',
      });
    });

    it('deve repassar campos do body e userId do JWT ao service', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken('PHARMACIST', 'uuid-pharm-001')}`)
        .send(makeBody({ destination: 'DISCARD' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          dispensationId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          reason: 'Paciente não compareceu para retirada',
          quantity: 1,
          destination: 'DISCARD',
          userId: 'uuid-pharm-001',
        }),
      );
    });

    it('deve aceitar destination "DISCARD"', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ destination: 'DISCARD' }));

      expect(res.status).toBe(200);
      expect(res.body.destination).toBe('DISCARD');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/pharmacy/returns').send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'PHARMACIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(undefined);
        const res = await request(app)
          .post('/api/pharmacy/returns')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(200);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/pharmacy/returns')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando o body está vazio', async () => {
      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('deve retornar 422 quando dispensationId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ dispensationId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'dispensationId' })]),
      );
    });

    it('deve retornar 422 quando reason tem menos de 5 caracteres', async () => {
      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ reason: 'Aba' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'reason' })]),
      );
    });

    it('deve retornar 422 quando destination é inválido', async () => {
      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ destination: 'KEEP' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando quantity é menor que 1', async () => {
      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ quantity: 0 }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a dispensação não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Dispensação'));

      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ALREADY_RETURNED', 'Dispensação já devolvida'),
      );

      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ALREADY_RETURNED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/pharmacy/returns')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
