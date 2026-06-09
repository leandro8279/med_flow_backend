import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/pharmacies/factories/services/makeDispenseMedicationService', () => ({
  makeDispenseMedicationService: vi.fn(() => ({ execute: mockExecute })),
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
    prescriptionId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    medicationId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    patientId: 'c3d4e5f6-a7b8-4012-8def-123456789012',
    quantity: 2,
    batchId: 'd4e5f6a7-b8c9-4123-8efa-234567890123',
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/pharmacy', pharmacyRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/pharmacy/dispense', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com mensagem de sucesso', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken('PHARMACIST')}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ message: 'Dispensação realizada com sucesso' });
    });

    it('deve repassar os campos do body e o userId do JWT ao service', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken('PHARMACIST', 'uuid-pharm-001')}`)
        .send(makeBody({ secondCheckBy: 'e5f6a7b8-c9d0-4234-8fab-345678901234' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          prescriptionId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          medicationId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          patientId: 'c3d4e5f6-a7b8-4012-8def-123456789012',
          quantity: 2,
          batchId: 'd4e5f6a7-b8c9-4123-8efa-234567890123',
          secondCheckBy: 'e5f6a7b8-c9d0-4234-8fab-345678901234',
          userId: 'uuid-pharm-001',
        }),
      );
    });

    it('deve funcionar sem o campo opcional secondCheckBy', async () => {
      mockExecute.mockResolvedValue(undefined);
      const { secondCheckBy: _, ...bodyWithout } = makeBody({ secondCheckBy: undefined });

      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithout);

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ quantity: 2 }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/pharmacy/dispense').send(makeBody());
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
          .post('/api/pharmacy/dispense')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/pharmacy/dispense')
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
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('deve retornar 422 quando prescriptionId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ prescriptionId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'prescriptionId' })]),
      );
    });

    it('deve retornar 422 quando quantity é menor que 1', async () => {
      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ quantity: 0 }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'quantity' })]),
      );
    });

    it('deve retornar 422 quando batchId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ batchId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o service lança NotFoundError', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Prescrição'));

      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('INSUFFICIENT_STOCK', 'Estoque insuficiente'),
      );

      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/pharmacy/dispense')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
