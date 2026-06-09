import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListUserService } from './IListUserService';
import { ListUserService } from './ListUserService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-user-001',
    name: 'João Silva',
    cpf: '52998224725',
    email: 'joao@hospital.com',
    passwordHash: 'hashed-password',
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

const makeParams = (
  overrides: Partial<IListUserService.Params> = {},
): IListUserService.Params => ({
  page: 1,
  limit: 10,
  role: 'DOCTOR',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListUserService', () => {
  let usersRepository: IUsersRepository;
  let service: IListUserService;

  beforeEach(() => {
    vi.restoreAllMocks();
    usersRepository = new UsersRepository();
    service = new ListUserService(usersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem usuários', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'list').mockResolvedValue({
        users: [
          makeUser(),
          makeUser({ id: 'uuid-user-002', name: 'Maria Santos', role: 'NURSE' }),
        ],
        total: 2,
      });
    });

    it('deve retornar a lista e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.users).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve repassar os params ao repositório sem transformação', async () => {
      const params = makeParams({ page: 2, limit: 5, role: 'NURSE' });

      await service.execute(params);

      expect(usersRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o total vindo do repositório', async () => {
      vi.spyOn(usersRepository, 'list').mockResolvedValue({ users: [makeUser()], total: 42 });

      const result = await service.execute(makeParams());

      expect(result.total).toBe(42);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(usersRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem usuários', () => {
    it('deve retornar lista vazia e total zero', async () => {
      vi.spyOn(usersRepository, 'list').mockResolvedValue({ users: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.users).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Filtros e paginação ───────────────────────────────────────────────────────
  describe('filtros e paginação', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'list').mockResolvedValue({ users: [], total: 0 });
    });

    it.each([
      [1, 10],
      [2, 25],
      [5, 5],
    ])('deve repassar page %i e limit %i ao repositório', async (page, limit) => {
      await service.execute(makeParams({ page, limit }));

      expect(usersRepository.list).toHaveBeenCalledWith(expect.objectContaining({ page, limit }));
    });

    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve repassar role=%s ao repositório',
      async (role) => {
        await service.execute(makeParams({ role }));

        expect(usersRepository.list).toHaveBeenCalledWith(expect.objectContaining({ role }));
      },
    );
  });
});
