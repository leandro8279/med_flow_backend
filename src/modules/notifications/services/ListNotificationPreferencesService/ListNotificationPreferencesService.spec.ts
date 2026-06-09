import {
  NotificationChannel,
  NotificationType,
} from '@/modules/notifications/entities/Notification';
import { NotificationPreference } from '@/modules/notifications/entities/NotificationPreference';
import {
  INotificationPreferencesRepository,
  NotificationPreferencesRepository,
} from '@/modules/notifications/repositories/NotificationPreferencesRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListNotificationPreferencesService } from './IListNotificationPreferencesService';
import { ListNotificationPreferencesService } from './ListNotificationPreferencesService';

// ── Factories ────────────────────────────────────────────────────────────────

function makePreference(overrides: Partial<NotificationPreference> = {}): NotificationPreference {
  return {
    id: 'uuid-pref-001',
    userId: 'uuid-user-001',
    user: null as any,
    type: NotificationType.APPOINTMENT_REMINDER,
    channel: NotificationChannel.IN_APP,
    isEnabled: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IListNotificationPreferencesService.Params> = {},
): IListNotificationPreferencesService.Params => ({
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListNotificationPreferencesService', () => {
  let notificationPreferencesRepository: INotificationPreferencesRepository;
  let service: IListNotificationPreferencesService;

  beforeEach(() => {
    vi.restoreAllMocks();
    notificationPreferencesRepository = new NotificationPreferencesRepository();
    service = new ListNotificationPreferencesService(notificationPreferencesRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem preferências', () => {
    beforeEach(() => {
      vi.spyOn(notificationPreferencesRepository, 'listByUserId').mockResolvedValue([
        makePreference(),
        makePreference({ id: 'uuid-pref-002', type: NotificationType.EXAM_RESULT }),
      ]);
    });

    it('deve retornar a lista de preferências', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve buscar pelo userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(notificationPreferencesRepository.listByUserId).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const prefs = [makePreference(), makePreference({ id: 'uuid-pref-002' })];
      vi.spyOn(notificationPreferencesRepository, 'listByUserId').mockResolvedValue(prefs);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(prefs);
    });

    it('deve chamar listByUserId exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(notificationPreferencesRepository.listByUserId).toHaveBeenCalledTimes(1);
    });
  });

  // ── Sem preferências ─────────────────────────────────────────────────────────
  describe('quando o usuário não possui preferências cadastradas', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(notificationPreferencesRepository, 'listByUserId').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Isolamento por userId ────────────────────────────────────────────────────
  describe('isolamento de usuário', () => {
    it('deve usar o userId exato ao chamar o repositório', async () => {
      vi.spyOn(notificationPreferencesRepository, 'listByUserId').mockResolvedValue([]);

      await service.execute(makeParams({ userId: 'uuid-user-xyz' }));

      expect(notificationPreferencesRepository.listByUserId).toHaveBeenCalledWith('uuid-user-xyz');
      expect(notificationPreferencesRepository.listByUserId).not.toHaveBeenCalledWith('uuid-user-001');
    });
  });
});
