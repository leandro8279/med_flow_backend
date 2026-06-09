import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/users/factories/services/makeUpdateUserService', () => ({
  makeUpdateUserService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { usersRouter } from '@/modules/users/routes/users.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { ConflictError, ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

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

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: TARGET_ID,
    name: 'Usuário Atualizado',
    cpf: '98765432100',
    email: 'atualizado@example.com',
    role: 'NURSE',
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: null,
    crmState: null,
    crmExpiresAt: null,
    coren: 'COREN12345',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-06-01'),
    deletedAt: null,
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/users', usersRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('PATCH /api/users/:id', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com o usuário atualizado', async () => {
      mockExecute.mockResolvedValue(makeUser());

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Usuário Atualizado' });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: TARGET_ID, name: 'Usuário Atualizado' });
    });

    it('deve repassar targetId, actorId e os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeUser());

      await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN', ACTOR_ID)}`)
        .send({ name: 'Novo Nome', role: 'NURSE' });

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          targetId: TARGET_ID,
          actorId: ACTOR_ID,
          name: 'Novo Nome',
          role: 'NURSE',
        }),
      );
    });

    it('deve aceitar atualização de isBlocked', async () => {
      mockExecute.mockResolvedValue(makeUser({ isBlocked: true }));

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ isBlocked: true });

      expect(res.status).toBe(200);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ isBlocked: true }),
      );
    });

    it('deve aceitar atualização de isActive', async () => {
      mockExecute.mockResolvedValue(makeUser({ isActive: false }));

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
    });

    it('deve aceitar atualização de blockedUntil com datetime ISO', async () => {
      mockExecute.mockResolvedValue(makeUser());

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ blockedUntil: '2026-12-31T23:59:59.000Z' });

      expect(res.status).toBe(200);
    });

    it('deve aceitar atualização de crm e crmState', async () => {
      mockExecute.mockResolvedValue(makeUser({ crm: 'CRM99999', crmState: 'RJ' }));

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ crm: 'CRM99999', crmState: 'RJ' });

      expect(res.status).toBe(200);
    });

    it('deve aceitar atualização de password válida', async () => {
      mockExecute.mockResolvedValue(makeUser());

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ password: 'Senha123' });

      expect(res.status).toBe(200);
    });
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando o body está vazio (nenhum campo)', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando name é muito curto (< 2 chars)', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'X' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando email é inválido', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ email: 'nao-e-email' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando role é inválido', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ role: 'SUPERUSER' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando password não atende os requisitos', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ password: 'fraca' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando crmState tem tamanho diferente de 2', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ crmState: 'SPP' });

      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando blockedUntil não é um datetime válido', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ blockedUntil: 'nao-e-data' });

      expect(res.status).toBe(422);
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .send({ name: 'Qualquer' });
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', 'Bearer token-invalido')
        .send({ name: 'Qualquer' });
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir role "ADMIN"', async () => {
      mockExecute.mockResolvedValue(makeUser());
      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send({ name: 'Qualquer Nome' });
      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .patch(`/api/users/${TARGET_ID}`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send({ name: 'Qualquer Nome' });
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando usuário não existe', async () => {
      mockExecute.mockRejectedValue(new NotFoundError('USER'));

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Qualquer Nome' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('USER_NOT_FOUND');
    });

    it('deve retornar 409 quando e-mail já está em uso', async () => {
      mockExecute.mockRejectedValue(
        new ConflictError('USER_EMAIL_CONFLICT', 'E-mail já cadastrado'),
      );

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ email: 'existente@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('USER_EMAIL_CONFLICT');
    });

    it('deve retornar 403 quando admin tenta alterar o próprio role', async () => {
      mockExecute.mockRejectedValue(
        new ForbiddenError('Administrador não pode alterar o próprio perfil'),
      );

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ role: 'DOCTOR' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('deve retornar 403 quando admin tenta bloquear a própria conta', async () => {
      mockExecute.mockRejectedValue(
        new ForbiddenError('Administrador não pode bloquear a própria conta'),
      );

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ isBlocked: true });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .patch(`/api/users/${TARGET_ID}`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({ name: 'Qualquer Nome' });

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
