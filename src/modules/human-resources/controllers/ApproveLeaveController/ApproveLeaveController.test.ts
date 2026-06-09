import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/human-resources/factories/services/makeApproveLeaveService', () => ({
  makeApproveLeaveService: vi.fn(() => ({ execute: mockExecute })),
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
const LEAVE_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const USER_ID = 'f6a7b8c9-d0e1-4345-9bfa-456789012345';

function makeToken(role = 'ADMIN', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeLeave(overrides: Record<string, unknown> = {}) {
  return {
    id: LEAVE_ID,
    staffId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    staff: null,
    type: LeaveType.VACATION,
    startDate: new Date('2026-07-01'),
    endDate: new Date('2026-07-15'),
    reason: null,
    approvedBy: USER_ID,
    status: LeaveStatus.APPROVED,
    approvedAt: new Date('2026-06-09'),
    documentUrl: null,
    daysUsed: 15,
    createdAt: new Date('2026-06-01'),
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

describe('PATCH /api/hr/leaves/:id/approve', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a licença aprovada', async () => {
      mockExecute.mockResolvedValue(makeLeave());

      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: LEAVE_ID,
        status: LeaveStatus.APPROVED,
      });
    });

    it('deve repassar leaveId do param e userId do JWT ao service', async () => {
      mockExecute.mockResolvedValue(makeLeave());

      await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', USER_ID)}`);

      expect(mockExecute).toHaveBeenCalledWith({
        leaveId: LEAVE_ID,
        userId: USER_ID,
      });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeLeave());

      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('staff_id');
      expect(res.body).toHaveProperty('start_date');
      expect(res.body).toHaveProperty('end_date');
      expect(res.body).toHaveProperty('approved_by');
      expect(res.body).toHaveProperty('approved_at');
      expect(res.body).toHaveProperty('days_used');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).patch(`/api/hr/leaves/${LEAVE_ID}/approve`);
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeLeave());
      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);
      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a licença não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Licença'));

      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ALREADY_APPROVED', 'Licença já foi aprovada'),
      );

      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ALREADY_APPROVED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/hr/leaves/${LEAVE_ID}/approve`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
