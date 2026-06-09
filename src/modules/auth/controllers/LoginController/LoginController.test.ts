import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/auth/factories/services/makeLoginService', () => ({
  makeLoginService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/shared/infra/http/middlewares/rateLimiter.middleware', () => ({
  authRateLimiter: (_req: any, _res: any, next: any) => next(),
  defaultRateLimiter: (_req: any, _res: any, next: any) => next(),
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

function makeBody(overrides: Record<string, unknown> = {}) {
  return { cpf: '529.982.247-25', password: 'Senha@123', ...overrides };
}

function makeLoginResult() {
  return {
    expiresIn: 3600,
    accessToken: 'access-token-jwt',
    refreshToken: 'refresh-token-uuid',
    user: { id: 'uuid-user-001', name: 'João Silva', email: 'joao@hospital.com', role: 'DOCTOR' },
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando as credenciais são válidas', () => {
    it('deve retornar 200 com accessToken, refreshToken e dados do usuário', async () => {
      mockExecute.mockResolvedValue(makeLoginResult());

      const res = await request(app).post('/api/auth/login').send(makeBody());

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        access_token: 'access-token-jwt',
        refresh_token: 'refresh-token-uuid',
        expires_in: 3600,
      });
      expect(res.body.user).toMatchObject({
        id: 'uuid-user-001',
        name: 'João Silva',
        role: 'DOCTOR',
      });
    });

    it('deve chamar o service com o CPF limpo (sem máscara)', async () => {
      mockExecute.mockResolvedValue(makeLoginResult());

      await request(app).post('/api/auth/login').send(makeBody({ cpf: '529.982.247-25' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ cpf: '52998224725' }),
      );
    });

    it('deve repassar o CPF sem máscara diretamente', async () => {
      mockExecute.mockResolvedValue(makeLoginResult());

      await request(app).post('/api/auth/login').send(makeBody({ cpf: '52998224725' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ cpf: '52998224725' }),
      );
    });

    it('deve chamar o service com a senha informada', async () => {
      mockExecute.mockResolvedValue(makeLoginResult());

      await request(app).post('/api/auth/login').send(makeBody({ password: 'MinhaS3nha' }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'MinhaS3nha' }),
      );
    });
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando o body está vazio', async () => {
      const res = await request(app).post('/api/auth/login').send({});

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toBeInstanceOf(Array);
    });

    it('deve retornar 422 quando o CPF tem menos de 11 caracteres', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send(makeBody({ cpf: '1234' }));

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'cpf' })]),
      );
    });

    it('deve retornar 422 quando a senha tem menos de 6 caracteres', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send(makeBody({ password: '123' }));

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app).post('/api/auth/login').send({});

      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 401 quando o service lança UnauthorizedError', async () => {
      const { UnauthorizedError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new UnauthorizedError('Credenciais inválidas'));

      const res = await request(app).post('/api/auth/login').send(makeBody());

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 404 quando o service lança NotFoundError', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Usuário'));

      const res = await request(app).post('/api/auth/login').send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados do service', async () => {
      mockExecute.mockRejectedValue(new Error('Database connection lost'));

      const res = await request(app).post('/api/auth/login').send(makeBody());

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
