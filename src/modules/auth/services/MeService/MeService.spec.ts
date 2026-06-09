import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IMeService } from './IMeService';
import { MeService } from './MeService';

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

const makeParams = (overrides: Partial<IMeService.Params> = {}): IMeService.Params => ({
  userId: 'uuid-user-001',
  ...overrides,
});

describe('MeService', () => {
  let usersRepository: IUsersRepository;
  let meService: IMeService;

  beforeEach(() => {
    vi.restoreAllMocks();

    usersRepository = new UsersRepository();
    meService = new MeService(usersRepository);
  });

  // ── Casos felizes ───────────────────────────────────────────────────────────
  describe('quando o usuário existe', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
    });

    it('deve retornar os dados do usuário sem o campo passwordHash', async () => {
      const result = await meService.execute(makeParams());

      expect(result).not.toHaveProperty('passwordHash');
    });

    it('deve retornar os campos esperados do usuário', async () => {
      const result = await meService.execute(makeParams());

      expect(result).toMatchObject({
        id: 'uuid-user-001',
        name: 'João Silva',
        email: 'joao@hospital.com',
        role: 'DOCTOR',
        isActive: true,
        isBlocked: false,
      });
    });

    it('deve buscar o usuário pelo userId recebido nos params', async () => {
      await meService.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(usersRepository.findById).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve chamar findById exatamente uma vez', async () => {
      await meService.execute(makeParams());

      expect(usersRepository.findById).toHaveBeenCalledTimes(1);
    });

    it('deve retornar os campos de médico quando o usuário possui CRM', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(
        makeUser({ role: 'DOCTOR', crm: '123456', crmState: 'SP', crmExpiresAt: new Date('2028-12-31') }),
      );

      const result = await meService.execute(makeParams());

      expect(result).toMatchObject({ crm: '123456', crmState: 'SP' });
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('deve retornar o campo coren quando o usuário é enfermeiro', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(
        makeUser({ role: 'NURSE', coren: 'COREN-SP 123456' }),
      );

      const result = await meService.execute(makeParams());

      expect(result).toMatchObject({ role: 'NURSE', coren: 'COREN-SP 123456' });
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('deve retornar campos de data corretamente', async () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ createdAt }));

      const result = await meService.execute(makeParams());

      expect(result.createdAt).toEqual(createdAt);
    });

    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'FINANCIAL', 'PATIENT'] as const)(
      'deve retornar os dados para usuário com role "%s"',
      async (role) => {
        vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ role }));

        const result = await meService.execute(makeParams());

        expect(result.role).toBe(role);
        expect(result).not.toHaveProperty('passwordHash');
      },
    );
  });

  // ── Usuário não encontrado ──────────────────────────────────────────────────
  describe('quando o usuário não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(meService.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(meService.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('deve lançar erro com code contendo "NOT_FOUND"', async () => {
      await expect(meService.execute(makeParams())).rejects.toMatchObject({
        code: expect.stringContaining('NOT_FOUND'),
      });
    });
  });
});
