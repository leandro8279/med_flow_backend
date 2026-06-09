import { RefreshToken } from '@/modules/auth/entities/RefreshToken';

import { UnauthorizedError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { TokenProvider, ITokenProvider } from '../../providers/TokenProvider';
import { RefreshTokenRepository, IRefreshTokenRepository } from '../../repositories/RefreshTokenRepository';
import { IRefreshAuthService } from './IRefreshAuthService';
import { RefreshAuthService } from './RefreshAuthService';

function makeRefreshToken(overrides: Partial<RefreshToken> = {}): RefreshToken {
  return {
    id: 'uuid-rt-001',
    token: 'valid-refresh-token-hex',
    userId: 'uuid-user-001',
    user: {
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
    },
    expiresAt: dayjs().add(7, 'day').toDate(),
    usedAt: null,
    revokedAt: null,
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IRefreshAuthService.Params> = {}): IRefreshAuthService.Params => ({
  refreshToken: 'valid-refresh-token-hex',
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0',
  ...overrides,
});

describe('RefreshAuthService', () => {
  let refreshTokenRepository: IRefreshTokenRepository;
  let tokenProvider: ITokenProvider;
  let refreshAuthService: IRefreshAuthService;

  beforeEach(() => {
    vi.restoreAllMocks();

    refreshTokenRepository = new RefreshTokenRepository();
    tokenProvider = new TokenProvider();

    refreshAuthService = new RefreshAuthService(refreshTokenRepository, tokenProvider);
  });

  // ── Casos felizes ───────────────────────────────────────────────────────────
  describe('quando o refresh token é válido', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(makeRefreshToken());
      vi.spyOn(refreshTokenRepository, 'updateById').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('new-access-token');
    });

    it('deve retornar novo accessToken, refreshToken e expiresIn', async () => {
      const result = await refreshAuthService.execute(makeParams());

      expect(result.accessToken).toBe('new-access-token');
      expect(typeof result.refreshToken).toBe('string');
      expect(result.refreshToken.length).toBeGreaterThan(0);
      expect(result.expiresIn).toBe(900);
    });

    it('deve retornar o novo refreshToken como string hexadecimal de 128 caracteres', async () => {
      const result = await refreshAuthService.execute(makeParams());

      expect(result.refreshToken).toMatch(/^[0-9a-f]{128}$/);
    });

    it('deve gerar o accessToken com os dados do usuário vinculado ao token', async () => {
      await refreshAuthService.execute(makeParams());

      expect(tokenProvider.generateSignature).toHaveBeenCalledWith(
        expect.objectContaining({ sub: 'uuid-user-001', role: 'DOCTOR', name: 'João Silva' }),
      );
    });

    it('deve marcar o refresh token como utilizado antes de gerar os novos tokens', async () => {
      await refreshAuthService.execute(makeParams());

      expect(refreshTokenRepository.updateById).toHaveBeenCalledWith(
        'uuid-rt-001',
        expect.objectContaining({ usedAt: expect.any(Date) }),
      );
    });

    it('deve criar um novo refresh token no repositório', async () => {
      await refreshAuthService.execute(makeParams());

      expect(refreshTokenRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uuid-user-001',
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0',
          expiresAt: expect.any(Date),
        }),
      );
    });

    it('deve salvar um refreshToken diferente do token recebido', async () => {
      const result = await refreshAuthService.execute(makeParams());

      expect(result.refreshToken).not.toBe('valid-refresh-token-hex');
    });

    it('deve buscar o token pelo valor exato recebido nos params', async () => {
      await refreshAuthService.execute(makeParams({ refreshToken: 'valid-refresh-token-hex' }));

      expect(refreshTokenRepository.findByToken).toHaveBeenCalledWith('valid-refresh-token-hex');
    });

    it('deve chamar generateSignature apenas uma vez', async () => {
      await refreshAuthService.execute(makeParams());

      expect(tokenProvider.generateSignature).toHaveBeenCalledTimes(1);
    });

    it('deve chamar create no repositório apenas uma vez', async () => {
      await refreshAuthService.execute(makeParams());

      expect(refreshTokenRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  // ── Token não encontrado ────────────────────────────────────────────────────
  describe('quando o refresh token não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(null);
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem "Refresh token inválido"', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Refresh token inválido');
    });

    it('não deve gerar novo accessToken', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });

    it('não deve criar novo refresh token', async () => {
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Token revogado ──────────────────────────────────────────────────────────
  describe('quando o refresh token foi revogado', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({ revokedAt: new Date('2026-01-05T00:00:00.000Z') }),
      );
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem de reutilização de token', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow(
        'Refresh token reutilizado — todos os tokens foram revogados',
      );
    });

    it('deve revogar todos os tokens do usuário como medida de segurança', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.update).toHaveBeenCalledWith(
        'uuid-user-001',
        expect.objectContaining({ revokedAt: expect.any(Date) }),
      );
    });

    it('não deve gerar novo accessToken', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });

    it('não deve criar novo refresh token', async () => {
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Token já utilizado ──────────────────────────────────────────────────────
  describe('quando o refresh token já foi utilizado', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({ usedAt: new Date('2026-01-05T00:00:00.000Z') }),
      );
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem "Refresh token já foi utilizado"', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Refresh token já foi utilizado');
    });

    it('não deve revogar tokens do usuário (diferente de token revogado)', async () => {
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.update).not.toHaveBeenCalled();
    });

    it('não deve gerar novo accessToken', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });

    it('não deve criar novo refresh token', async () => {
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Token expirado ──────────────────────────────────────────────────────────
  describe('quando o refresh token está expirado', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({ expiresAt: dayjs().subtract(1, 'second').toDate() }),
      );
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem "Refresh token expirado"', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Refresh token expirado');
    });

    it('não deve gerar novo accessToken', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });

    it('não deve criar novo refresh token', async () => {
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    });

    it('deve aceitar token com expiresAt exatamente no futuro', async () => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({ expiresAt: dayjs().add(1, 'second').toDate() }),
      );
      vi.spyOn(refreshTokenRepository, 'updateById').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(refreshAuthService.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Usuário inativo ─────────────────────────────────────────────────────────
  describe('quando o usuário vinculado ao token está inativo', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({ user: { ...makeRefreshToken().user, isActive: false } }),
      );
    });

    it('deve lançar UnauthorizedError', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);
    });

    it('deve lançar erro com mensagem "Usuário inativo"', async () => {
      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Usuário inativo');
    });

    it('não deve gerar novo accessToken', async () => {
      vi.spyOn(tokenProvider, 'generateSignature').mockResolvedValue('token');

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(tokenProvider.generateSignature).not.toHaveBeenCalled();
    });

    it('não deve criar novo refresh token', async () => {
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    });

    it('não deve marcar o token como utilizado', async () => {
      vi.spyOn(refreshTokenRepository, 'updateById').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrowError(UnauthorizedError);

      expect(refreshTokenRepository.updateById).not.toHaveBeenCalled();
    });
  });

  // ── Ordem das validações ────────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve verificar existência do token antes de qualquer outra validação', async () => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(null);
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Refresh token inválido');

      expect(refreshTokenRepository.update).not.toHaveBeenCalled();
    });

    it('deve verificar revogação antes de verificar se foi utilizado', async () => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({
          revokedAt: new Date('2026-01-05T00:00:00.000Z'),
          usedAt: new Date('2026-01-04T00:00:00.000Z'),
        }),
      );
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow(
        'Refresh token reutilizado — todos os tokens foram revogados',
      );
    });

    it('deve verificar usedAt antes de verificar expiração', async () => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({
          usedAt: new Date('2026-01-04T00:00:00.000Z'),
          expiresAt: dayjs().subtract(1, 'day').toDate(),
        }),
      );

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Refresh token já foi utilizado');
    });

    it('deve verificar expiração antes de verificar se o usuário está ativo', async () => {
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(
        makeRefreshToken({
          expiresAt: dayjs().subtract(1, 'day').toDate(),
          user: { ...makeRefreshToken().user, isActive: false },
        }),
      );

      await expect(refreshAuthService.execute(makeParams())).rejects.toThrow('Refresh token expirado');
    });

    it('deve marcar como utilizado antes de gerar o novo accessToken', async () => {
      const order: string[] = [];
      vi.spyOn(refreshTokenRepository, 'findByToken').mockResolvedValue(makeRefreshToken());
      vi.spyOn(refreshTokenRepository, 'updateById').mockImplementation(async () => { order.push('updateById'); });
      vi.spyOn(tokenProvider, 'generateSignature').mockImplementation(async () => { order.push('generateSignature'); return 'token'; });
      vi.spyOn(refreshTokenRepository, 'create').mockResolvedValue(undefined);

      await refreshAuthService.execute(makeParams());

      expect(order[0]).toBe('updateById');
      expect(order[1]).toBe('generateSignature');
    });
  });
});
