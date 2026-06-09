import { IAuditLogsRepository, AuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RefreshTokenRepository, IRefreshTokenRepository } from '../../repositories/RefreshTokenRepository';
import { ILogoutService } from './ILogoutService';
import { LogoutService } from './LogoutService';

const makeParams = (overrides: Partial<ILogoutService.Params> = {}): ILogoutService.Params => ({
  userId: 'uuid-user-001',
  ...overrides,
});

describe('LogoutService', () => {
  let refreshTokenRepository: IRefreshTokenRepository;
  let auditLogsRepository: IAuditLogsRepository;
  let logoutService: ILogoutService;

  beforeEach(() => {
    vi.restoreAllMocks();

    refreshTokenRepository = new RefreshTokenRepository();
    auditLogsRepository = new AuditLogsRepository();

    logoutService = new LogoutService(refreshTokenRepository, auditLogsRepository);
  });

  // ── Logout com refreshToken específico ─────────────────────────────────────
  describe('quando refreshToken é fornecido', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'updateByTokenAndUserId').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
    });

    it('deve resolver sem erros', async () => {
      await expect(
        logoutService.execute(makeParams({ refreshToken: 'token-hex-abc' })),
      ).resolves.not.toThrow();
    });

    it('deve chamar updateByTokenAndUserId com userId, refreshToken e revokedAt', async () => {
      await logoutService.execute(makeParams({ refreshToken: 'token-hex-abc' }));

      expect(refreshTokenRepository.updateByTokenAndUserId).toHaveBeenCalledWith(
        'uuid-user-001',
        'token-hex-abc',
        expect.objectContaining({ revokedAt: expect.any(Date) }),
      );
    });

    it('não deve chamar update (revogação em massa) quando refreshToken é fornecido', async () => {
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);

      await logoutService.execute(makeParams({ refreshToken: 'token-hex-abc' }));

      expect(refreshTokenRepository.update).not.toHaveBeenCalled();
    });

    it('deve registrar a ação de LOGOUT no auditLogsRepository', async () => {
      await logoutService.execute(makeParams({ refreshToken: 'token-hex-abc' }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-001', action: 'LOGOUT', resource: 'auth' }),
      );
    });

    it('deve chamar updateByTokenAndUserId antes de criar o log de auditoria', async () => {
      const order: string[] = [];
      vi.spyOn(refreshTokenRepository, 'updateByTokenAndUserId').mockImplementation(async () => { order.push('updateByTokenAndUserId'); });
      vi.spyOn(auditLogsRepository, 'create').mockImplementation(async () => { order.push('auditCreate'); });

      await logoutService.execute(makeParams({ refreshToken: 'token-hex-abc' }));

      expect(order[0]).toBe('updateByTokenAndUserId');
      expect(order[1]).toBe('auditCreate');
    });
  });

  // ── Logout sem refreshToken (revogação em massa) ───────────────────────────
  describe('quando refreshToken não é fornecido', () => {
    beforeEach(() => {
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
    });

    it('deve resolver sem erros', async () => {
      await expect(logoutService.execute(makeParams())).resolves.not.toThrow();
    });

    it('deve chamar update revogando todos os tokens do usuário', async () => {
      await logoutService.execute(makeParams());

      expect(refreshTokenRepository.update).toHaveBeenCalledWith(
        'uuid-user-001',
        expect.objectContaining({ revokedAt: expect.any(Date) }),
      );
    });

    it('não deve chamar updateByTokenAndUserId quando refreshToken não é fornecido', async () => {
      vi.spyOn(refreshTokenRepository, 'updateByTokenAndUserId').mockResolvedValue(undefined);

      await logoutService.execute(makeParams());

      expect(refreshTokenRepository.updateByTokenAndUserId).not.toHaveBeenCalled();
    });

    it('deve registrar a ação de LOGOUT no auditLogsRepository', async () => {
      await logoutService.execute(makeParams());

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-001', action: 'LOGOUT', resource: 'auth' }),
      );
    });

    it('deve chamar update antes de criar o log de auditoria', async () => {
      const order: string[] = [];
      vi.spyOn(refreshTokenRepository, 'update').mockImplementation(async () => { order.push('update'); });
      vi.spyOn(auditLogsRepository, 'create').mockImplementation(async () => { order.push('auditCreate'); });

      await logoutService.execute(makeParams());

      expect(order[0]).toBe('update');
      expect(order[1]).toBe('auditCreate');
    });

    it('deve aceitar userId como string qualquer', async () => {
      await expect(logoutService.execute(makeParams({ userId: 'outro-uuid-999' }))).resolves.not.toThrow();

      expect(refreshTokenRepository.update).toHaveBeenCalledWith('outro-uuid-999', expect.any(Object));
    });
  });

  // ── Comportamento com refreshToken undefined vs ausente ────────────────────
  describe('distinção entre logout parcial e total', () => {
    it('deve usar updateByTokenAndUserId quando refreshToken é uma string não-vazia', async () => {
      vi.spyOn(refreshTokenRepository, 'updateByTokenAndUserId').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);

      await logoutService.execute({ userId: 'uuid-user-001', refreshToken: 'qualquer-token' });

      expect(refreshTokenRepository.updateByTokenAndUserId).toHaveBeenCalledTimes(1);
      expect(refreshTokenRepository.update).not.toHaveBeenCalled();
    });

    it('deve usar update (massa) quando refreshToken é undefined', async () => {
      vi.spyOn(refreshTokenRepository, 'updateByTokenAndUserId').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);

      await logoutService.execute({ userId: 'uuid-user-001' });

      expect(refreshTokenRepository.update).toHaveBeenCalledTimes(1);
      expect(refreshTokenRepository.updateByTokenAndUserId).not.toHaveBeenCalled();
    });

    it('deve registrar LOGOUT no audit independentemente do modo de revogação', async () => {
      vi.spyOn(refreshTokenRepository, 'updateByTokenAndUserId').mockResolvedValue(undefined);
      vi.spyOn(refreshTokenRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);

      await logoutService.execute({ userId: 'uuid-user-001', refreshToken: 'token' });
      await logoutService.execute({ userId: 'uuid-user-001' });

      expect(auditLogsRepository.create).toHaveBeenCalledTimes(2);
    });
  });
});
