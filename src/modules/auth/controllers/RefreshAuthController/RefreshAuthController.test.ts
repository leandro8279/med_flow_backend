import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/auth/factories/services/makeRefreshAuthService', () => ({
  makeRefreshAuthService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { authRouter } from '@/modules/auth/routes/auth.route';

import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeRefreshResult() {
  return {
    expiresIn: 3600,
    accessToken: 'new-access-token',
    refreshToken: 'new-refresh-token',
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/auth/refresh', () => {
  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando o refreshToken é válido', () => {
    it('deve retornar 200 com novos tokens dentro de "auth"', async () => {
      mockExecute.mockResolvedValue(makeRefreshResult());

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'valid-refresh-token' });

      expect(res.status).toBe(200);
      expect(res.body.auth).toMatchObject({
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
        expires_in: 3600,
      });
    });

    it('deve chamar o service com o refreshToken do body', async () => {
      mockExecute.mockResolvedValue(makeRefreshResult());

      await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'meu-token-de-refresh' });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ refreshToken: 'meu-token-de-refresh' }),
      );
    });

    it('não requer Authorization header (rota pública)', async () => {
      mockExecute.mockResolvedValue(makeRefreshResult());

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'any-token' });

      expect(res.status).toBe(200);
    });
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando o refreshToken está ausente', async () => {
      const res = await request(app).post('/api/auth/refresh').send({});

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'refreshToken' })]),
      );
    });

    it('deve retornar 422 quando o refreshToken é string vazia', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: '' });

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'refreshToken' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app).post('/api/auth/refresh').send({});

      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 401 quando o service lança UnauthorizedError (token expirado/inválido)', async () => {
      const { UnauthorizedError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new UnauthorizedError('Refresh token inválido ou expirado'));

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'expired-token' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
      expect(res.body.error.message).toBe('Refresh token inválido ou expirado');
    });

    it('deve retornar 404 quando o service lança NotFoundError (token não encontrado)', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Refresh token'));

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'unknown-token' });

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('Database error'));

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'some-token' });

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
