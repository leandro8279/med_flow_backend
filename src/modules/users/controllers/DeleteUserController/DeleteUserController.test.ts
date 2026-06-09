import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/users/factories/services/makeDeleteUserService', () => ({
  makeDeleteUserService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { usersRouter } from '@/modules/users/routes/users.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { NotFoundError } from '@/shared/errors/AppError';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const ACTOR_ID = 'uuid-admin-001';
const TARGET_ID = 'uuid-user-002';

function makeToken(role = 'ADMIN', sub = ACTOR_ID) {
  return jwt.sign({ sub, name: 'Admin', role }, JWT_SECRET, { expiresIn: '1h' });
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/users', usersRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('DELETE /api/users/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 204 sem corpo ao excluir outro usuário', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(204);
      expect(res.body).toEqual({});
    });

    it('deve repassar o id ao service', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .delete(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ id: TARGET_ID }),
      );
    });
  });

  // ── Regra de negócio no controller ───────────────────────────────────────
  describe('regra de auto-exclusão', () => {
    it('deve retornar 403 quando admin tenta excluir a própria conta', async () => {
      const res = await request(app)
        .delete(`/api/users/${ACTOR_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', ACTOR_ID)}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('não deve chamar o service quando admin tenta se auto-excluir', async () => {
      await request(app)
        .delete(`/api/users/${ACTOR_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', ACTOR_ID)}`);

      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).delete(`/api/users/${TARGET_ID}`);
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .delete(`/api/users/${TARGET_ID}`)
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir role "ADMIN"', async () => {
      mockExecute.mockResolvedValue(undefined);
      const res = await request(app)
        .delete(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);
      expect(res.status).toBe(204);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .delete(`/api/users/${TARGET_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando usuário não existe', async () => {
      mockExecute.mockRejectedValue(new NotFoundError('USER'));

      const res = await request(app)
        .delete(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('USER_NOT_FOUND');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .delete(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
