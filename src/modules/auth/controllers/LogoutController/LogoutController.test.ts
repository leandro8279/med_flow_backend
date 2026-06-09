import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/auth/factories/services/makeLogoutService', () => ({
  makeLogoutService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { authRouter } from '@/modules/auth/routes/auth.route';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'DOCTOR', sub = 'uuid-user-001'): string {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/auth/logout', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 204 sem corpo', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ refreshToken: 'refresh-token-uuid' });

      expect(res.status).toBe(204);
      expect(res.body).toEqual({});
    });

    it('deve retornar 204 mesmo sem refreshToken (campo opcional)', async () => {
      mockExecute.mockResolvedValue(undefined);

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(204);
    });

    it('deve chamar o service com o userId extraído do token JWT', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-user-001')}`)
        .send({ refreshToken: 'refresh-token-uuid' });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-001' }),
      );
    });

    it('deve chamar o service com o refreshToken do body', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ refreshToken: 'meu-refresh-token' });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ refreshToken: 'meu-refresh-token' }),
      );
    });

    it('deve chamar o service com refreshToken undefined quando não informado', async () => {
      mockExecute.mockResolvedValue(undefined);

      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ refreshToken: undefined }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/auth/logout').send({});

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer token-invalido')
        .send({});

      expect(res.status).toBe(401);
    });

    it('deve aceitar qualquer role autenticada', async () => {
      mockExecute.mockResolvedValue(undefined);

      for (const role of ['ADMIN', 'DOCTOR', 'NURSE', 'PATIENT']) {
        const res = await request(app)
          .post('/api/auth/logout')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({});

        expect(res.status).toBe(204);
      }
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('Unexpected error'));

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
