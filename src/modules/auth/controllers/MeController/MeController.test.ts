import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/auth/factories/services/makeMeService', () => ({
  makeMeService: vi.fn(() => ({ execute: mockExecute })),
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

function makeUserProfile(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-user-001',
    name: 'João Silva',
    cpf: '52998224725',
    email: 'joao@hospital.com',
    role: 'DOCTOR',
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: null,
    crmState: null,
    crmExpiresAt: null,
    coren: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/auth/me', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando o token é válido', () => {
    it('deve retornar 200 com os dados do usuário autenticado', async () => {
      mockExecute.mockResolvedValue(makeUserProfile());

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: 'uuid-user-001',
        name: 'João Silva',
        email: 'joao@hospital.com',
        role: 'DOCTOR',
      });
    });

    it('deve converter as chaves para snake_case', async () => {
      mockExecute.mockResolvedValue(makeUserProfile());

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('is_blocked');
      expect(res.body).toHaveProperty('failed_login_count');
      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.body).not.toHaveProperty('password_hash');
    });

    it('deve chamar o service com o userId extraído do JWT', async () => {
      mockExecute.mockResolvedValue(makeUserProfile());

      await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-user-42')}`);

      expect(mockExecute).toHaveBeenCalledWith({ userId: 'uuid-user-42' });
    });

    it('deve funcionar para qualquer role autenticada', async () => {
      mockExecute.mockResolvedValue(makeUserProfile());

      for (const role of ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT']) {
        const res = await request(app)
          .get('/api/auth/me')
          .set('Authorization', `Bearer ${makeToken(role)}`);

        expect(res.status).toBe(200);
      }
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token-invalido');

      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token expirado', async () => {
      const expired = jwt.sign({ sub: 'uuid-001', name: 'User', role: 'DOCTOR' }, JWT_SECRET, {
        expiresIn: -1,
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expired}`);

      expect(res.status).toBe(401);
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o service lança NotFoundError', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Usuário'));

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('Unexpected error'));

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
