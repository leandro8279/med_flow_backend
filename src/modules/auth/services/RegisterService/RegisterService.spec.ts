import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { ConflictError, ValidationError } from '@/shared/errors/AppError';
import * as cpfUtils from '@/shared/utils/cpf';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HashProvider, IHashProvider } from '../../providers/HashProvider';
import { IRegisterService } from './IRegisterService';
import { RegisterService } from './RegisterService';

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

const makeParams = (overrides = {}) =>
  ({
    name: 'João Silva',
    cpf: '529.982.247-25',
    email: 'joao@hospital.com',
    password: 'Senha@123',
    role: 'DOCTOR',
    ...overrides,
  }) as IRegisterService.Params;

describe('RegisterService', () => {
  let usersRepository: IUsersRepository;
  let registerService: IRegisterService;
  let hashProvider: IHashProvider;

  beforeEach(() => {
    vi.restoreAllMocks();

    hashProvider = new HashProvider();
    usersRepository = new UsersRepository();

    registerService = new RegisterService(usersRepository, hashProvider);
  });

  // ── Casos felizes ──────────────────────────────────────────────────────────
  describe('Quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(null);
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(null);
    });

    it('deve criar o usuário e retornar sem o campo passwordHash', async () => {
      const storedUser = makeUser();
      vi.spyOn(usersRepository, 'create').mockResolvedValue(storedUser);
      const result = await registerService.execute(makeParams());

      expect(result).not.toHaveProperty('passwordHash');
      expect(result.id).toBe(storedUser.id);
      expect(result.name).toBe(storedUser.name);
      expect(result.email).toBe(storedUser.email);
      expect(result.role).toBe(storedUser.role);
    });

    it('deve limpar a máscara do CPF antes de salvar', async () => {
      const storedUser = makeUser();
      vi.spyOn(usersRepository, 'create').mockResolvedValue(storedUser);
      await registerService.execute(makeParams({ cpf: '529.982.247-25' }));

      expect(usersRepository.create).toHaveBeenCalledWith(expect.objectContaining({ cpf: '52998224725' }));
    });

    it('deve aceitar CPF sem máscara', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      await registerService.execute(makeParams({ cpf: '52998224725' }));

      expect(usersRepository.create).toHaveBeenCalledWith(expect.objectContaining({ cpf: '52998224725' }));
    });

    it('deve passar a senha já hasheada para o repositório', async () => {
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('bcrypt-hash-xyz');
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser({ passwordHash: 'bcrypt-hash-xyz' }));

      await registerService.execute(makeParams({ password: 'Senha@123' }));

      expect(hashProvider.generateHash).toHaveBeenCalledWith('Senha@123');
      expect(usersRepository.create).toHaveBeenCalledWith(expect.objectContaining({ passwordHash: 'bcrypt-hash-xyz' }));
    });

    it('deve criar usuário com role ADMIN', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser({ role: 'ADMIN' }));

      const result = await registerService.execute(makeParams({ role: 'ADMIN' }));

      expect(result.role).toBe('ADMIN');
    });

    it('deve criar usuário com role NURSE e campo coren', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser({ role: 'NURSE', coren: 'COREN-SP 123456' }));

      const result = await registerService.execute(
        makeParams({ role: 'NURSE', coren: 'COREN-SP 123456', cpf: '46140420075' }),
      );

      expect(result.role).toBe('NURSE');
      expect(result.coren).toBe('COREN-SP 123456');
    });

    it('deve criar médico com CRM, estado e data de expiração', async () => {
      const expires = '2028-12-31T00:00:00.000Z';
      vi.spyOn(usersRepository, 'create').mockResolvedValue(
        makeUser({ crm: '123456', crmState: 'SP', crmExpiresAt: new Date(expires) }),
      );

      const result = await registerService.execute(
        makeParams({ crm: '123456', crmState: 'SP', crmExpiresAt: expires }),
      );

      expect(result.crm).toBe('123456');
      expect(result.crmState).toBe('SP');
    });

    it('deve consultar o repositório com o CPF limpo (sem máscara)', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      await registerService.execute(makeParams({ cpf: '529.982.247-25' }));

      expect(usersRepository.findByCPF).toHaveBeenCalledWith('52998224725');
    });

    it('deve consultar o repositório com o email original', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      await registerService.execute(makeParams({ email: 'joao@hospital.com' }));

      expect(usersRepository.findByEmail).toHaveBeenCalledWith('joao@hospital.com');
    });

    it('deve chamar create apenas uma vez', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      await registerService.execute(makeParams());

      expect(usersRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve chamar generateHash apenas uma vez', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue(undefined);

      await registerService.execute(makeParams());

      expect(hashProvider.generateHash).toHaveBeenCalledTimes(1);
    });

    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'FINANCIAL', 'PATIENT'] as const)(
      'deve aceitar a role "%s"',
      async (role) => {
        vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser({ role }));

        const result = await registerService.execute(makeParams({ role, cpf: '46140420075' }));

        expect(result.role).toBe(role);
      },
    );
  });

  // ── Validação de CPF ───────────────────────────────────────────────────────
  describe('validação do CPF', () => {
    it('deve lançar ValidationError para CPF com dígitos verificadores inválidos', async () => {
      await expect(registerService.execute(makeParams({ cpf: '123.456.789-00' }))).rejects.toThrowError(
        ValidationError,
      );
    });

    it('deve lançar ValidationError para CPF com todos os dígitos iguais', async () => {
      await expect(registerService.execute(makeParams({ cpf: '111.111.111-11' }))).rejects.toThrowError(
        ValidationError,
      );
    });

    it('deve lançar ValidationError para CPF "000.000.000-00"', async () => {
      await expect(registerService.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(
        ValidationError,
      );
    });

    it('deve incluir a mensagem "CPF inválido" no erro', async () => {
      await expect(registerService.execute(makeParams({ cpf: '999.999.999-99' }))).rejects.toThrow('CPF inválido');
    });

    it('não deve consultar o repositório quando o CPF é inválido', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      await expect(registerService.execute(makeParams({ cpf: '123.456.789-00' }))).rejects.toThrowError(
        ValidationError,
      );

      expect(usersRepository.findByCPF).not.toHaveBeenCalled();
      expect(usersRepository.findByEmail).not.toHaveBeenCalled();
      expect(usersRepository.create).not.toHaveBeenCalled();
    });

    it('não deve fazer hash da senha quando o CPF é inválido', async () => {
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('senha');
      await expect(registerService.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(
        ValidationError,
      );

      expect(hashProvider.generateHash).not.toHaveBeenCalled();
    });

    it.each(['52998224725', '529.982.247-25', '46140420075', '11122233396'])(
      'deve aceitar CPF válido "%s"',
      async (cpf) => {
        vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(null);
        vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(null);
        vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser({ cpf: cpf.replace(/\D/g, '') }));

        await expect(registerService.execute(makeParams({ cpf }))).resolves.not.toThrow();
      },
    );
  });

  // ── Conflito de CPF ────────────────────────────────────────────────────────
  describe('quando o CPF já está cadastrado', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
    });

    it('deve lançar ConflictError', async () => {
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);
    });

    it('deve lançar erro com code USER_CPF_CONFLICT', async () => {
      await expect(registerService.execute(makeParams())).rejects.toMatchObject({
        code: 'USER_CPF_CONFLICT',
      });
    });

    it('deve lançar erro com statusCode 409', async () => {
      await expect(registerService.execute(makeParams())).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it('não deve verificar o email quando o CPF já existe', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(usersRepository.findByEmail).not.toHaveBeenCalled();
    });

    it('não deve criar o usuário quando o CPF já existe', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'create').mockResolvedValue(null);
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(usersRepository.create).not.toHaveBeenCalled();
    });

    it('não deve hashear a senha quando o CPF já existe', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'create').mockResolvedValue(null);
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('senha');
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(hashProvider.generateHash).not.toHaveBeenCalled();
    });
  });

  // ── Conflito de email ──────────────────────────────────────────────────────
  describe('quando o email já está cadastrado', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(null);
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());
    });

    it('deve lançar ConflictError', async () => {
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);
    });

    it('deve lançar erro com code USER_EMAIL_CONFLICT', async () => {
      await expect(registerService.execute(makeParams())).rejects.toMatchObject({
        code: 'USER_EMAIL_CONFLICT',
      });
    });

    it('deve lançar erro com statusCode 409', async () => {
      await expect(registerService.execute(makeParams())).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it('não deve criar o usuário quando o email já existe', async () => {
      vi.spyOn(usersRepository, 'create').mockResolvedValue(makeUser());
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(usersRepository.create).not.toHaveBeenCalled();
    });

    it('não deve hashear a senha quando o email já existe', async () => {
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('senha');
      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(hashProvider.generateHash).not.toHaveBeenCalled();
    });
  });

  // ── Ordem das validações ───────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve validar CPF antes de consultar o repositório', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      await expect(registerService.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(
        ValidationError,
      );

      expect(usersRepository.findByCPF).not.toHaveBeenCalled();
    });

    it('deve verificar CPF no banco antes do email', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());

      await expect(registerService.execute(makeParams())).rejects.toMatchObject({
        code: 'USER_CPF_CONFLICT',
      });

      expect(usersRepository.findByEmail).not.toHaveBeenCalled();
    });

    it('deve verificar email antes de hashear a senha', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'findByEmail').mockResolvedValue(makeUser());
      vi.spyOn(hashProvider, 'generateHash').mockResolvedValue('senha');

      await expect(registerService.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(hashProvider.generateHash).not.toHaveBeenCalled();
    });
  });
});
