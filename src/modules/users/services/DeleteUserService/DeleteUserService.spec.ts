import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IDeleteUserService } from './IDeleteUserService';
import { DeleteUserService } from './DeleteUserService';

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
  overrides: Partial<IDeleteUserService.Params> = {},
): IDeleteUserService.Params => ({
  id: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('DeleteUserService', () => {
  let usersRepository: IUsersRepository;
  let service: IDeleteUserService;

  beforeEach(() => {
    vi.restoreAllMocks();
    usersRepository = new UsersRepository();
    service = new DeleteUserService(usersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o usuário existe', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'delete').mockResolvedValue(undefined);
    });

    it('deve concluir sem lançar erros', async () => {
      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });

    it('deve deletar o usuário usando o id encontrado', async () => {
      await service.execute(makeParams());

      expect(usersRepository.delete).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve usar o id do usuário encontrado mesmo que seja diferente do param', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ id: 'uuid-user-real' }));

      await service.execute(makeParams());

      expect(usersRepository.delete).toHaveBeenCalledWith('uuid-user-real');
    });

    it('deve buscar o usuário pelo id informado', async () => {
      await service.execute(makeParams({ id: 'uuid-user-abc' }));

      expect(usersRepository.findById).toHaveBeenCalledWith('uuid-user-abc');
    });

    it('deve chamar delete exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(usersRepository.delete).toHaveBeenCalledTimes(1);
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

    it('não deve chamar delete quando o usuário não existe', async () => {
      vi.spyOn(usersRepository, 'delete').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(usersRepository.delete).not.toHaveBeenCalled();
    });
  });
});
