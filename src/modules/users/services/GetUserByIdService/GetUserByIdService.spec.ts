import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetUserByIdService } from './IGetUserByIdService';
import { GetUserByIdService } from './GetUserByIdService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-user-001',
    name: 'João Silva',
    cpf: '52998224725',
    email: 'joao@hospital.com',
    passwordHash: 'hashed-password-secreto',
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
  overrides: Partial<IGetUserByIdService.Params> = {},
): IGetUserByIdService.Params => ({
  id: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetUserByIdService', () => {
  let usersRepository: IUsersRepository;
  let service: IGetUserByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    usersRepository = new UsersRepository();
    service = new GetUserByIdService(usersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o usuário existe', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
    });

    it('deve retornar os dados do usuário', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-user-001', name: 'João Silva' });
    });

    it('deve omitir o campo passwordHash da resposta', async () => {
      const result = await service.execute(makeParams());

      expect(result).not.toHaveProperty('passwordHash');
    });

    it('deve buscar o usuário pelo id informado', async () => {
      await service.execute(makeParams({ id: 'uuid-user-999' }));

      expect(usersRepository.findById).toHaveBeenCalledWith('uuid-user-999');
    });

    it('deve retornar todos os outros campos do usuário', async () => {
      const user = makeUser({ name: 'Maria', role: 'NURSE', crm: '12345' });
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(user);

      const result = await service.execute(makeParams());

      expect(result).toMatchObject({
        id: user.id,
        name: 'Maria',
        role: 'NURSE',
        crm: '12345',
      });
    });

    it('deve chamar findById exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(usersRepository.findById).toHaveBeenCalledTimes(1);
    });
  });

  // ── Usuário não encontrado ────────────────────────────────────────────────────
  describe('quando o usuário não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('deve lançar erro com code USER_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'USER_NOT_FOUND_NOT_FOUND',
      });
    });
  });
});
