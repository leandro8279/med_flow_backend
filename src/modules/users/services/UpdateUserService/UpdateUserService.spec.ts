import { HashProvider, IHashProvider } from '@/modules/auth/providers/HashProvider';
import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { ConflictError, ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IUpdateUserService } from './IUpdateUserService';
import { UpdateUserService } from './UpdateUserService';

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
    failedLoginCount: 3,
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
  overrides: Partial<IUpdateUserService.Params> = {},
): IUpdateUserService.Params => ({
  targetId: 'uuid-user-001',
  actorId: 'uuid-admin-001',
  name: 'João Atualizado',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('UpdateUserService', () => {
  let usersRepository: IUsersRepository;
  let hashProvider: IHashProvider;
  let service: IUpdateUserService;

  beforeEach(() => {
    vi.restoreAllMocks();
    usersRepository = new UsersRepository();
    hashProvider = new HashProvider();
    service = new UpdateUserService(usersRepository, hashProvider);
  });

  // ── Caso feliz — atualização simples ─────────────────────────────────────────
  describe('quando o usuário existe e os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser({ name: 'João Atualizado' }));
    });

    it('deve retornar o usuário atualizado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-user-001' });
    });

    it('deve chamar update com o id do usuário encontrado', async () => {
      await service.execute(makeParams());

      expect(usersRepository.update).toHaveBeenCalledWith('uuid-user-001', expect.anything());
    });

    it('deve usar o id real do usuário encontrado ao atualizar', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ id: 'uuid-user-real' }));

      await service.execute(makeParams());

      expect(usersRepository.update).toHaveBeenCalledWith('uuid-user-real', expect.anything());
    });

    it('deve buscar o usuário pelo targetId informado', async () => {
      await service.execute(makeParams({ targetId: 'uuid-user-xyz' }));

      expect(usersRepository.findById).toHaveBeenCalledWith('uuid-user-xyz');
    });

    it('deve repassar campos como name, crm e coren ao repositório', async () => {
      await service.execute(makeParams({ name: 'Dr. Novo', crm: '99999', crmState: 'SP', coren: null }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ name: 'Dr. Novo', crm: '99999', crmState: 'SP' }),
      );
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(usersRepository.update).toHaveBeenCalledTimes(1);
    });
  });

  // ── Atualização de senha ──────────────────────────────────────────────────────
  describe('quando uma nova senha é fornecida', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());
    });

    it('deve gerar o hash da nova senha', async () => {
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('novo-hash');

      await service.execute(makeParams({ password: 'NovaSenha@123' }));

      expect(hashProvider.generateHash).toHaveBeenCalledWith('NovaSenha@123');
    });

    it('deve enviar passwordHash gerado ao repositório', async () => {
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('novo-hash-gerado');

      await service.execute(makeParams({ password: 'NovaSenha@123' }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ passwordHash: 'novo-hash-gerado' }),
      );
    });

    it('não deve chamar generateHash quando senha não é fornecida', async () => {
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('hash');

      await service.execute(makeParams({ password: undefined }));

      expect(hashProvider.generateHash).not.toHaveBeenCalled();
    });
  });

  // ── Atualização de e-mail ─────────────────────────────────────────────────────
  describe('quando um novo e-mail é fornecido', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ email: 'atual@hospital.com' }));
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());
    });

    it('deve verificar duplicidade quando o e-mail é diferente do atual', async () => {
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(null);

      await service.execute(makeParams({ email: 'novo@hospital.com' }));

      expect(usersRepository.findByEmail).toHaveBeenCalledWith('novo@hospital.com');
    });

    it('não deve verificar duplicidade quando o e-mail é igual ao atual', async () => {
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());

      await service.execute(makeParams({ email: 'atual@hospital.com' }));

      expect(usersRepository.findByEmail).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictError quando o novo e-mail já está em uso', async () => {
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser({ id: 'uuid-outro' }));

      await expect(
        service.execute(makeParams({ email: 'novo@hospital.com' })),
      ).rejects.toThrowError(ConflictError);
    });

    it('deve lançar erro com code USER_EMAIL_CONFLICT', async () => {
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser({ id: 'uuid-outro' }));

      await expect(
        service.execute(makeParams({ email: 'novo@hospital.com' })),
      ).rejects.toMatchObject({ code: 'USER_EMAIL_CONFLICT', statusCode: 409 });
    });

    it('não deve chamar update quando há conflito de e-mail', async () => {
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser({ id: 'uuid-outro' }));
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ email: 'novo@hospital.com' })),
      ).rejects.toThrowError(ConflictError);

      expect(usersRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Conversão de datas ────────────────────────────────────────────────────────
  describe('quando blockedUntil é fornecido', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());
    });

    it('deve converter blockedUntil de string para Date', async () => {
      await service.execute(makeParams({ blockedUntil: '2027-01-01T00:00:00.000Z' }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ blockedUntil: expect.any(Date) }),
      );
    });

    it('deve converter blockedUntil para null quando vazio', async () => {
      await service.execute(makeParams({ blockedUntil: '' }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ blockedUntil: null }),
      );
    });
  });

  describe('quando crmExpiresAt é fornecido', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());
    });

    it('deve converter crmExpiresAt de string para Date', async () => {
      await service.execute(makeParams({ crmExpiresAt: '2028-06-30' }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ crmExpiresAt: expect.any(Date) }),
      );
    });

    it('deve converter crmExpiresAt para null quando vazio', async () => {
      await service.execute(makeParams({ crmExpiresAt: '' }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ crmExpiresAt: null }),
      );
    });
  });

  // ── Desbloqueio — reset de contadores ────────────────────────────────────────
  describe('quando isBlocked é definido como false (desbloqueio)', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ isBlocked: true, failedLoginCount: 5 }));
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());
    });

    it('deve zerar failedLoginCount ao desbloquear', async () => {
      await service.execute(makeParams({ isBlocked: false }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ failedLoginCount: 0 }),
      );
    });

    it('deve limpar blockedUntil ao desbloquear', async () => {
      await service.execute(makeParams({ isBlocked: false }));

      expect(usersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ blockedUntil: null }),
      );
    });

    it('não deve zerar failedLoginCount quando isBlocked é true', async () => {
      await service.execute(makeParams({ isBlocked: true, targetId: 'uuid-user-001', actorId: 'uuid-admin-001' }));

      const updateCall = vi.mocked(usersRepository.update).mock.calls[0][1];
      expect(updateCall).not.toHaveProperty('failedLoginCount', 0);
    });
  });

  // ── Regras de negócio: auto-bloqueio e auto-alteração de role ────────────────
  describe('quando o actor tenta alterar o próprio role', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ id: 'uuid-admin-001' }));
    });

    it('deve lançar ForbiddenError', async () => {
      await expect(
        service.execute(makeParams({ targetId: 'uuid-admin-001', actorId: 'uuid-admin-001', role: 'NURSE' })),
      ).rejects.toThrowError(ForbiddenError);
    });

    it('deve lançar erro com statusCode 403', async () => {
      await expect(
        service.execute(makeParams({ targetId: 'uuid-admin-001', actorId: 'uuid-admin-001', role: 'NURSE' })),
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    it('não deve chamar update quando a regra é violada', async () => {
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ targetId: 'uuid-admin-001', actorId: 'uuid-admin-001', role: 'NURSE' })),
      ).rejects.toThrowError(ForbiddenError);

      expect(usersRepository.update).not.toHaveBeenCalled();
    });

    it('deve permitir alterar o role de outro usuário', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ id: 'uuid-user-001' }));
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ targetId: 'uuid-user-001', actorId: 'uuid-admin-001', role: 'NURSE' })),
      ).resolves.not.toThrow();
    });
  });

  describe('quando o actor tenta bloquear a própria conta', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ id: 'uuid-admin-001' }));
    });

    it('deve lançar ForbiddenError', async () => {
      await expect(
        service.execute(makeParams({ targetId: 'uuid-admin-001', actorId: 'uuid-admin-001', isBlocked: true })),
      ).rejects.toThrowError(ForbiddenError);
    });

    it('deve lançar erro com statusCode 403', async () => {
      await expect(
        service.execute(makeParams({ targetId: 'uuid-admin-001', actorId: 'uuid-admin-001', isBlocked: true })),
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    it('não deve chamar update quando a regra é violada', async () => {
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ targetId: 'uuid-admin-001', actorId: 'uuid-admin-001', isBlocked: true })),
      ).rejects.toThrowError(ForbiddenError);

      expect(usersRepository.update).not.toHaveBeenCalled();
    });

    it('deve permitir bloquear outro usuário', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ id: 'uuid-user-001' }));
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ targetId: 'uuid-user-001', actorId: 'uuid-admin-001', isBlocked: true })),
      ).resolves.not.toThrow();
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

    it('não deve chamar update quando o usuário não existe', async () => {
      vi.spyOn(usersRepository, 'update').mockResolvedValue(makeUser());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(usersRepository.update).not.toHaveBeenCalled();
    });
  });
});
