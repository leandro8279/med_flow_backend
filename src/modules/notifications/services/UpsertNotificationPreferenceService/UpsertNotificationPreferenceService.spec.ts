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

import { IUpsertNotificationPreferenceService } from './IUpsertNotificationPreferenceService';
import { UpsertNotificationPreferenceService } from './UpsertNotificationPreferenceService';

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
  overrides: Partial<IUpsertNotificationPreferenceService.Params> = {},
): IUpsertNotificationPreferenceService.Params => ({
  userId: 'uuid-user-001',
  type: NotificationType.APPOINTMENT_REMINDER,
  channel: NotificationChannel.IN_APP,
  isEnabled: true,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('UpsertNotificationPreferenceService', () => {
  let notificationPreferencesRepository: INotificationPreferencesRepository;
  let service: IUpsertNotificationPreferenceService;

  beforeEach(() => {
    vi.restoreAllMocks();
    notificationPreferencesRepository = new NotificationPreferencesRepository();
    service = new UpsertNotificationPreferenceService(notificationPreferencesRepository);
  });

  // ── Preferência já existe — update ────────────────────────────────────────────
  describe('quando a preferência já existe para o usuário e tipo', () => {
    beforeEach(() => {
      vi.spyOn(notificationPreferencesRepository, 'findByUserId').mockResolvedValue(makePreference());
      vi.spyOn(notificationPreferencesRepository, 'update').mockResolvedValue(
        makePreference({ channel: NotificationChannel.EMAIL, isEnabled: false }),
      );
    });

    it('deve retornar a preferência atualizada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-pref-001' });
    });

    it('deve chamar update com o id da preferência encontrada', async () => {
      vi.spyOn(notificationPreferencesRepository, 'findByUserId').mockResolvedValue(
        makePreference({ id: 'uuid-pref-real' }),
      );

      await service.execute(makeParams());

      expect(notificationPreferencesRepository.update).toHaveBeenCalledWith('uuid-pref-real', expect.anything());
    });

    it('deve atualizar channel e isEnabled conforme params', async () => {
      await service.execute(makeParams({ channel: NotificationChannel.EMAIL, isEnabled: false }));

      expect(notificationPreferencesRepository.update).toHaveBeenCalledWith(
        'uuid-pref-001',
        expect.objectContaining({ channel: NotificationChannel.EMAIL, isEnabled: false }),
      );
    });

    it('não deve chamar create quando preferência já existe', async () => {
      vi.spyOn(notificationPreferencesRepository, 'create').mockResolvedValue(makePreference());

      await service.execute(makeParams());

      expect(notificationPreferencesRepository.create).not.toHaveBeenCalled();
    });

    it('deve chamar findByUserId com userId e type corretos', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001', type: NotificationType.EXAM_RESULT }));

      expect(notificationPreferencesRepository.findByUserId).toHaveBeenCalledWith(
        'uuid-user-001',
        NotificationType.EXAM_RESULT,
      );
    });
  });

  // ── Preferência não existe — create ──────────────────────────────────────────
  describe('quando a preferência não existe para o usuário e tipo', () => {
    beforeEach(() => {
      vi.spyOn(notificationPreferencesRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(notificationPreferencesRepository, 'create').mockResolvedValue(makePreference());
    });

    it('deve retornar a preferência criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-pref-001' });
    });

    it('deve criar com userId, type, channel e isEnabled corretos', async () => {
      await service.execute(
        makeParams({ userId: 'uuid-user-001', type: NotificationType.EXAM_RESULT, channel: NotificationChannel.EMAIL, isEnabled: true }),
      );

      expect(notificationPreferencesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uuid-user-001',
          type: NotificationType.EXAM_RESULT,
          channel: NotificationChannel.EMAIL,
          isEnabled: true,
        }),
      );
    });

    it('deve usar isEnabled = true como padrão quando não fornecido', async () => {
      await service.execute(makeParams({ isEnabled: undefined as any }));

      expect(notificationPreferencesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isEnabled: true }),
      );
    });

    it('deve usar channel IN_APP como padrão quando não fornecido', async () => {
      await service.execute(makeParams({ channel: undefined as any }));

      expect(notificationPreferencesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ channel: NotificationChannel.IN_APP }),
      );
    });

    it('não deve chamar update quando preferência não existe', async () => {
      vi.spyOn(notificationPreferencesRepository, 'update').mockResolvedValue(makePreference());

      await service.execute(makeParams());

      expect(notificationPreferencesRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Todos os tipos de notificação ────────────────────────────────────────────
  describe('com diferentes tipos de notificação', () => {
    beforeEach(() => {
      vi.spyOn(notificationPreferencesRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(notificationPreferencesRepository, 'create').mockResolvedValue(makePreference());
    });

    it.each(Object.values(NotificationType))(
      'deve criar preferência para o tipo %s',
      async (type) => {
        await service.execute(makeParams({ type }));

        expect(notificationPreferencesRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ type }),
        );
      },
    );
  });

  // ── Todos os canais ───────────────────────────────────────────────────────────
  describe('com diferentes canais', () => {
    beforeEach(() => {
      vi.spyOn(notificationPreferencesRepository, 'findByUserId').mockResolvedValue(makePreference());
      vi.spyOn(notificationPreferencesRepository, 'update').mockResolvedValue(makePreference());
    });

    it.each(Object.values(NotificationChannel))(
      'deve atualizar preferência com o canal %s',
      async (channel) => {
        await service.execute(makeParams({ channel }));

        expect(notificationPreferencesRepository.update).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ channel }),
        );
      },
    );
  });
});
