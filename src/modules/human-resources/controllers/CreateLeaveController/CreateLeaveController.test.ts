import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/human-resources/factories/services/makeCreateLeaveService', () => ({
  makeCreateLeaveService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { humanResourcesRouter } from '@/modules/human-resources/routes/human-resource.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { LeaveStatus, LeaveType } from '@/modules/human-resources/entities/Leave';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const STAFF_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    staffId: STAFF_ID,
    type: LeaveType.VACATION,
    startDate: '2026-07-01',
    endDate: '2026-07-15',
    ...overrides,
  };
}

function makeLeave(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    staffId: STAFF_ID,
    staff: null,
    type: LeaveType.VACATION,
    startDate: new Date('2026-07-01'),
    endDate: new Date('2026-07-15'),
    reason: null,
    approvedBy: null,
    status: LeaveStatus.PENDING,
    approvedAt: null,
    documentUrl: null,
    daysUsed: 15,
    createdAt: new Date('2026-06-09'),
    updatedAt: new Date('2026-06-09'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hr', humanResourcesRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/hr/leaves', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a licença criada', async () => {
      mockExecute.mockResolvedValue(makeLeave());

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        staff_id: STAFF_ID,
        type: LeaveType.VACATION,
        status: LeaveStatus.PENDING,
      });
    });

    it('deve repassar todos os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeLeave({ reason: 'Férias anuais programadas' }));

      await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ reason: 'Férias anuais programadas' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_ID,
          type: LeaveType.VACATION,
          startDate: '2026-07-01',
          endDate: '2026-07-15',
          reason: 'Férias anuais programadas',
        }),
      );
    });

    it('deve aceitar reason como campo opcional', async () => {
      mockExecute.mockResolvedValue(makeLeave());

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
    });

    it.each([
      LeaveType.VACATION,
      LeaveType.SICK,
      LeaveType.MATERNITY,
      LeaveType.PATERNITY,
      LeaveType.BEREAVEMENT,
      LeaveType.OTHER,
    ])('deve aceitar type "%s"', async (type) => {
      mockExecute.mockResolvedValue(makeLeave({ type }));

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type }));

      expect(res.status).toBe(201);
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeLeave());

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('staff_id');
      expect(res.body).toHaveProperty('start_date');
      expect(res.body).toHaveProperty('end_date');
      expect(res.body).toHaveProperty('approved_by');
      expect(res.body).toHaveProperty('approved_at');
      expect(res.body).toHaveProperty('document_url');
      expect(res.body).toHaveProperty('days_used');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/hr/leaves').send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeLeave());
      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());
      expect(res.status).toBe(201);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/hr/leaves')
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
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando staffId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ staffId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'staffId' })]),
      );
    });

    it('deve retornar 422 quando type tem valor inválido', async () => {
      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: 'LICENCA_INVALIDA' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando startDate não está no formato YYYY-MM-DD', async () => {
      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ startDate: '01/07/2026' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'startDate' })]),
      );
    });

    it('deve retornar 422 quando endDate não está no formato YYYY-MM-DD', async () => {
      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ endDate: '15/07/2026' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o funcionário não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Funcionário'));

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('LEAVE_OVERLAP', 'Funcionário já possui licença no período'),
      );

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('LEAVE_OVERLAP');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/hr/leaves')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
