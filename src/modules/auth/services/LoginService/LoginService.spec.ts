import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { IAuditLogsRepository, AuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { AppError, BusinessRuleError, UnauthorizedError, ValidationError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { HashProvider, IHashProvider } from '../../providers/HashProvider';
import { TokenProvider, ITokenProvider } from '../../providers/TokenProvider';
import { LoginAttemptRepository, lLoginAttemptRepository } from '../../repositories/LoginAttemptRepository';
import { RefreshTokenRepository, IRefreshTokenRepository } from '../../repositories/RefreshTokenRepository';
import { ILoginService } from './ILoginService';
import { LoginService } from './LoginService';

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

const makeParams = (overrides: Partial<ILoginService.Params> = {}): ILoginService.Params => ({
  cpf: '529.982.247-25',
  password: 'Senha@123',
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0',
  ...overrides,
});

describe('LoginService', () => {
  let usersRepository: IUsersRepository;
  let loginAttemptRepository: lLoginAttemptRepository;
  let refreshTokenRepository: IRefreshTokenRepository;
  let auditLogsRepository: IAuditLogsRepository;
  let hashProvider: IHashProvider;
  let tokenProvider: ITokenProvider;
  let loginService: ILoginService;

  beforeEach(() => {
    vi.restoreAllMocks();

    usersRepository = new UsersRepository();
    loginAttemptRepository = new LoginAttemptRepository();
    refreshTokenRepository = new RefreshTokenRepository();
    auditLogsRepository = new AuditLogsRepository();
    hashProvider = new HashProvider();
    tokenProvider = new TokenProvider();

    loginService = new LoginService(
      usersRepository,
      loginAttemptRepository,
      refreshTokenRepository,
      auditLogsRepository,
      hashProvider,
      tokenProvider,
    );
  });

  // ── Casos felizes ───────────────────────────────────────────────────────────
  describe('quando as credenciais são válidas', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'resetFailedLogin').mockResolvedValue(undefined);
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(true);
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('access-token-xyz');
    });

    it('deve retornar accessToken, refreshToken, expiresIn e dados do usuário', async () => {
      const result = await loginService.execute(makeParams());

      expect(result.accessToken).toBe('access-token-xyz');
      expect(typeof result.refreshToken).toBe('string');
      expect(result.refreshToken.length).toBeGreaterThan(0);
      expect(result.expiresIn).toBe(900);
      expect(result.user).toMatchObject({
        id: 'uuid-user-001',
        name: 'João Silva',
        email: 'joao@hospital.com',
        role: 'DOCTOR',
      });
    });

    it('deve gerar o accessToken com sub, role e name do usuário', async () => {
      await loginService.execute(makeParams());

      expect(tokenProvider.generateSignature).toHaveBeenCalledWith(
        expect.objectContaining({ sub: 'uuid-user-001', role: 'DOCTOR', name: 'João Silva' }),
      );
    });

    it('deve resetar o contador de tentativas falhas no login bem-sucedido', async () => {
      await loginService.execute(makeParams());

      expect(usersRepository.resetFailedLogin).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve registrar tentativa de login bem-sucedida no loginAttemptRepository', async () => {
      await loginService.execute(makeParams());

      expect(loginAttemptRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, userId: 'uuid-user-001' }),
      );
    });

    it('deve criar novo refreshToken no repositório', async () => {
      await loginService.execute(makeParams());

      expect(refreshTokenRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-001', ipAddress: '127.0.0.1', userAgent: 'Mozilla/5.0' }),
      );
    });

    it('deve registrar a ação de LOGIN no auditLogsRepository', async () => {
      await loginService.execute(makeParams());

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-001', action: 'LOGIN', resource: 'auth' }),
      );
    });

    it('deve revogar refresh tokens anteriores para usuário com role != ADMIN', async () => {
      await loginService.execute(makeParams());

      expect(refreshTokenRepository.update).toHaveBeenCalledWith(
        'uuid-user-001',
        expect.objectContaining({ revokedAt: expect.any(Date) }),
      );
    });

    it('não deve revogar refresh tokens para usuário com role ADMIN', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser({ role: 'ADMIN' }));

      await loginService.execute(makeParams());

      expect(refreshTokenRepository.update).not.toHaveBeenCalled();
    });

    it('deve consultar o repositório com o CPF recebido nos params', async () => {
      await loginService.execute(makeParams({ cpf: '529.982.247-25' }));

      expect(usersRepository.findByCPF).toHaveBeenCalledWith('529.982.247-25');
    });

    it('deve chamar compareHash com a senha fornecida e o hash do usuário', async () => {
      await loginService.execute(makeParams({ password: 'Senha@123' }));

      expect(hashProvider.compareHash).toHaveBeenCalledWith('Senha@123', 'hashed-password');
    });

    it('deve chamar generateSignature apenas uma vez', async () => {
      await loginService.execute(makeParams());

      expect(tokenProvider.generateSignature).toHaveBeenCalledTimes(1);
    });

    it('deve retornar o refreshToken como string hexadecimal de 128 caracteres', async () => {
      const result = await loginService.execute(makeParams());

      expect(result.refreshToken).toMatch(/^[0-9a-f]{128}$/);
    });
  });

  // ── Validação de CPF ────────────────────────────────────────────────────────
  describe('validação do CPF', () => {
    it('deve lançar ValidationError para CPF com dígitos verificadores inválidos', async () => {
      await expect(loginService.execute(makeParams({ cpf: '123.456.789-00' }))).rejects.toThrowError(ValidationError);
    });

    it('deve lançar ValidationError para CPF com todos os dígitos iguais', async () => {
      await expect(loginService.execute(makeParams({ cpf: '111.111.111-11' }))).rejects.toThrowError(ValidationError);
    });

    it('deve lançar ValidationError para CPF "000.000.000-00"', async () => {
      await expect(loginService.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(ValidationError);
    });

    it('deve incluir a mensagem "CPF inválido" no erro', async () => {
      await expect(loginService.execute(makeParams({ cpf: '999.999.999-99' }))).rejects.toThrow('CPF inválido');
    });

    it('não deve consultar o repositório quando o CPF é inválido', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());

      await expect(loginService.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(ValidationError);

      expect(usersRepository.findByCPF).not.toHaveBeenCalled();
    });

    it('não deve registrar tentativa de login quando o CPF é inválido', async () => {
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);

      await expect(loginService.execute(makeParams({ cpf: '123.456.789-00' }))).rejects.toThrowError(ValidationError);

      expect(loginAttemptRepository.create).not.toHaveBeenCalled();
    });

    it.each(['52998224725', '529.982.247-25', '46140420075', '11122233396'])(
      'deve aceitar CPF válido "%s"',
      async (cpf) => {
        vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser({ cpf: cpf.replace(/\D/g, '') }));
        vi.spyOn(usersRepository, 'resetFailedLogin').mockResolvedValue(undefined);
        vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
        vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
        vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);
        vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
        vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(true);
        vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

        await expect(loginService.execute(makeParams({ cpf }))).resolves.not.toThrow();
      },
    );
  });

  // ── Usuário não encontrado ──────────────────────────────────────────────────
  describe('quando o usuário não é encontrado pelo CPF', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(null);
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem "CPF ou senha inválidos"', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrow('CPF ou senha inválidos');
    });

    it('deve registrar tentativa falha sem userId', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(loginAttemptRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ success: false }),
      );
      expect(loginAttemptRepository.create).toHaveBeenCalledWith(
        expect.not.objectContaining({ userId: expect.anything() }),
      );
    });

    it('não deve verificar a senha quando o usuário não existe', async () => {
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(false);

      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(hashProvider.compareHash).not.toHaveBeenCalled();
    });

    it('não deve gerar token quando o usuário não existe', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });
  });

  // ── Conta inativa ───────────────────────────────────────────────────────────
  describe('quando a conta do usuário está inativa', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser({ isActive: false }));
    });

    it('deve lançar AppError', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(AppError);
    });

    it('deve lançar erro com code USER_INACTIVE', async () => {
      await expect(loginService.execute(makeParams())).rejects.toMatchObject({ code: 'USER_INACTIVE' });
    });

    it('deve lançar erro com statusCode 403', async () => {
      await expect(loginService.execute(makeParams())).rejects.toMatchObject({ statusCode: 403 });
    });

    it('não deve verificar a senha quando a conta está inativa', async () => {
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(false);

      await expect(loginService.execute(makeParams())).rejects.toThrowError(AppError);

      expect(hashProvider.compareHash).not.toHaveBeenCalled();
    });

    it('não deve registrar tentativa de login quando a conta está inativa', async () => {
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);

      await expect(loginService.execute(makeParams())).rejects.toThrowError(AppError);

      expect(loginAttemptRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Conta bloqueada ─────────────────────────────────────────────────────────
  describe('quando a conta está bloqueada com blockedUntil no futuro', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(
        makeUser({ isBlocked: true, blockedUntil: dayjs().add(25, 'minute').toDate() }),
      );
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code ACCOUNT_BLOCKED', async () => {
      await expect(loginService.execute(makeParams())).rejects.toMatchObject({ code: 'ACCOUNT_BLOCKED' });
    });

    it('deve incluir o tempo restante em minutos na mensagem de erro', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrow(/minuto/);
    });

    it('não deve verificar a senha quando a conta está bloqueada', async () => {
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(false);

      await expect(loginService.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(hashProvider.compareHash).not.toHaveBeenCalled();
    });

    it('não deve gerar token quando a conta está bloqueada', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(loginService.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });
  });

  describe('quando a conta está bloqueada com blockedUntil expirado', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(
        makeUser({ isBlocked: true, blockedUntil: dayjs().subtract(1, 'minute').toDate() }),
      );
      vi.spyOn(usersRepository, 'resetFailedLogin').mockResolvedValue(undefined);
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(true);
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');
    });

    it('deve resetar o bloqueio e prosseguir com o login normalmente', async () => {
      await loginService.execute(makeParams());

      expect(usersRepository.resetFailedLogin).toHaveBeenCalled();
    });

    it('deve retornar tokens após o desbloqueio automático', async () => {
      const result = await loginService.execute(makeParams());

      expect(result.accessToken).toBe('token');
      expect(result.refreshToken).toBeTruthy();
    });
  });

  // ── Senha inválida ──────────────────────────────────────────────────────────
  describe('quando a senha é incorreta', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'incrementFailedLogin').mockResolvedValue(makeUser({ failedLoginCount: 1, isBlocked: false }));
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(false);
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem "CPF ou senha inválidos"', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrow('CPF ou senha inválidos');
    });

    it('deve incrementar o contador de tentativas falhas', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(usersRepository.incrementFailedLogin).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve registrar tentativa falha com userId', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(loginAttemptRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, userId: 'uuid-user-001' }),
      );
    });

    it('não deve gerar token quando a senha é inválida', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });

    it('não deve criar refreshToken quando a senha é inválida', async () => {
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('quando a senha inválida atinge o limite e bloqueia a conta', () => {
    beforeEach(() => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'incrementFailedLogin').mockResolvedValue(makeUser({ failedLoginCount: 5, isBlocked: true }));
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(false);
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code ACCOUNT_BLOCKED', async () => {
      await expect(loginService.execute(makeParams())).rejects.toMatchObject({ code: 'ACCOUNT_BLOCKED' });
    });

    it('deve incluir "5 tentativas" na mensagem de bloqueio', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrow(/5 tentativas/);
    });

    it('ainda deve registrar a tentativa falha antes de lançar o bloqueio', async () => {
      await expect(loginService.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(loginAttemptRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, userId: 'uuid-user-001' }),
      );
    });
  });

  // ── Ordem das validações ────────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve validar o CPF antes de consultar o repositório', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());

      await expect(loginService.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(ValidationError);

      expect(usersRepository.findByCPF).not.toHaveBeenCalled();
    });

    it('deve verificar a existência do usuário antes de comparar a senha', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(null);
      vi.spyOn(loginAttemptRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(false);

      await expect(loginService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(hashProvider.compareHash).not.toHaveBeenCalled();
    });

    it('deve verificar isActive antes de verificar o bloqueio', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(
        makeUser({ isActive: false, isBlocked: true, blockedUntil: dayjs().add(10, 'minute').toDate() }),
      );

      await expect(loginService.execute(makeParams())).rejects.toMatchObject({ code: 'USER_INACTIVE' });
    });

    it('deve verificar o bloqueio antes de comparar a senha', async () => {
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(
        makeUser({ isBlocked: true, blockedUntil: dayjs().add(10, 'minute').toDate() }),
      );
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(true);

      await expect(loginService.execute(makeParams())).rejects.toMatchObject({ code: 'ACCOUNT_BLOCKED' });

      expect(hashProvider.compareHash).not.toHaveBeenCalled();
    });

    it('deve resetar o login antes de registrar a tentativa bem-sucedida', async () => {
      const order: string[] = [];
      vi.spyOn(usersRepository, 'findByCPF').mockResolvedValue(makeUser());
      vi.spyOn(usersRepository, 'resetFailedLogin').mockImplementation(async () => { order.push('reset'); });
      vi.spyOn(loginAttemptRepository, 'create').mockImplementation(async () => { order.push('attempt'); });
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(hashProvider, 'compareHash').mockResolvedValue(true);
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await loginService.execute(makeParams());

      expect(order[0]).toBe('reset');
      expect(order[1]).toBe('attempt');
    });
  });
});
