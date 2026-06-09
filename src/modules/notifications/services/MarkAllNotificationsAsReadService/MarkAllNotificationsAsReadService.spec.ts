import {
  INotificationsRepository,
  NotificationsRepository,
} from '@/modules/notifications/repositories/NotificationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IMarkAllNotificationsAsReadService } from './IMarkAllNotificationsAsReadService';
import { MarkAllNotificationsAsReadService } from './MarkAllNotificationsAsReadService';

// ── Factories ────────────────────────────────────────────────────────────────

const makeParams = (
  overrides: Partial<IMarkAllNotificationsAsReadService.Params> = {},
): IMarkAllNotificationsAsReadService.Params => ({
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('MarkAllNotificationsAsReadService', () => {
  let notificationsRepository: INotificationsRepository;
  let service: IMarkAllNotificationsAsReadService;

  beforeEach(() => {
    vi.restoreAllMocks();
    notificationsRepository = new NotificationsRepository();
    service = new MarkAllNotificationsAsReadService(notificationsRepository);
  });

  // ── Delegação ao repositório ──────────────────────────────────────────────────
  describe('quando chamado com userId válido', () => {
    beforeEach(() => {
      vi.spyOn(notificationsRepository, 'updateMany').mockResolvedValue(undefined);
    });

    it('deve delegar ao repositório com o userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(notificationsRepository.updateMany).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve chamar updateMany exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(notificationsRepository.updateMany).toHaveBeenCalledTimes(1);
    });

    it('deve retornar undefined (void)', async () => {
      const result = await service.execute(makeParams());

      expect(result).toBeUndefined();
    });

    it('deve repassar diferentes userIds corretamente', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-xyz' }));

      expect(notificationsRepository.updateMany).toHaveBeenCalledWith('uuid-user-xyz');
    });
  });

  // ── Propagação de erros ───────────────────────────────────────────────────────
  describe('quando o repositório lança erro', () => {
    it('deve propagar o erro do repositório', async () => {
      const error = new Error('DB error');
      vi.spyOn(notificationsRepository, 'updateMany').mockRejectedValue(error);

      await expect(service.execute(makeParams())).rejects.toThrow('DB error');
    });
  });
});
