import 'reflect-metadata';

// ── Hoisted mocks (criados antes da avaliação de qualquer módulo) ─────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/auth/factories/services/makeRegisterService', () => ({
  makeRegisterService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports (após os mocks) ───────────────────────────────────────────────────
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { authRouter } from '@/modules/auth/routes/auth.route';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role: string = 'ADMIN', sub: string = 'uuid-admin-001'): string {
  return jwt.sign({ sub, name: 'Admin Test', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: 'João Silva',
    cpf: '529.982.247-25',
    email: 'joao@hospital.com',
    password: 'Senha@123',
    role: 'DOCTOR',
    ...overrides,
  };
}

function makeCreatedUser(overrides: Record<string, unknown> = {}) {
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

describe('POST /api/auth/register', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o usuário criado (sem passwordHash)', async () => {
      mockExecute.mockResolvedValue(makeCreatedUser());

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).not.toHaveProperty('password_hash');
      expect(res.body).toMatchObject({
        id: 'uuid-user-001',
        name: 'João Silva',
        email: 'joao@hospital.com',
        role: 'DOCTOR',
      });
    });

    it('deve chamar o service com os dados do body', async () => {
      mockExecute.mockResolvedValue(makeCreatedUser());

      await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'João Silva',
          email: 'joao@hospital.com',
          role: 'DOCTOR',
        }),
      );
    });

    it('deve converter as chaves da resposta para snake_case', async () => {
      mockExecute.mockResolvedValue(makeCreatedUser());

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('is_blocked');
      expect(res.body).toHaveProperty('failed_login_count');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 quando não há Authorization header', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(makeBody());

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', 'Bearer token-invalido')
        .send(makeBody());

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 com token expirado', async () => {
      const expired = jwt.sign({ sub: 'uuid-001', name: 'Admin', role: 'ADMIN' }, JWT_SECRET, {
        expiresIn: -1,
      });

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${expired}`)
        .send(makeBody());

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('deve retornar 401 quando o header não começa com "Bearer "', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', makeToken())
        .send(makeBody());

      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'FINANCIAL', 'PATIENT'] as const)(
      'deve retornar 403 para role "%s" (apenas ADMIN pode registrar)',
      async (role) => {
        const res = await request(app)
          .post('/api/auth/register')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());

        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe('FORBIDDEN');
      },
    );

    it('deve permitir a requisição para role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeCreatedUser());

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());

      expect(res.status).toBe(201);
    });
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    const token = () => makeToken('ADMIN');

    it('deve retornar 422 quando o body está vazio', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send({});

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toBeInstanceOf(Array);
    });

    it('deve retornar 422 para email inválido', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody({ email: 'nao-e-um-email' }));

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'email' })]),
      );
    });

    it('deve retornar 422 para senha fraca (sem maiúscula, minúscula e número)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody({ password: 'senhasimples' }));

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
      );
    });

    it('deve retornar 422 para role inválida', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody({ role: 'SUPER_ADMIN' }));

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'role' })]),
      );
    });

    it('deve retornar 422 quando o nome tem menos de 2 caracteres', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody({ name: 'A' }));

      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send({});

      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros de negócio do service ───────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    const token = () => makeToken('ADMIN');

    it('deve retornar 422 quando o service lança ValidationError (CPF inválido)', async () => {
      const { ValidationError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new ValidationError('CPF inválido'));

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.message).toBe('CPF inválido');
    });

    it('deve retornar 409 quando o service lança ConflictError por CPF duplicado', async () => {
      const { ConflictError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new ConflictError('USER_CPF_CONFLICT', 'CPF já cadastrado'));

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody());

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('USER_CPF_CONFLICT');
      expect(res.body.error.message).toBe('CPF já cadastrado');
    });

    it('deve retornar 409 quando o service lança ConflictError por email duplicado', async () => {
      const { ConflictError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new ConflictError('USER_EMAIL_CONFLICT', 'E-mail já cadastrado'),
      );

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody());

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('USER_EMAIL_CONFLICT');
    });

    it('deve retornar 500 para erros inesperados do service', async () => {
      mockExecute.mockRejectedValue(new Error('Unexpected database failure'));

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${token()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
