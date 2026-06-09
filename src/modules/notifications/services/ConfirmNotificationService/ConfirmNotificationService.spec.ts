import {
  NotificationChannel,
  NotificationPriority,
  NotificationStatus,
  NotificationType,
  Notification,
} from '@/modules/notifications/entities/Notification';
import {
  INotificationsRepository,
  NotificationsRepository,
} from '@/modules/notifications/repositories/NotificationsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IConfirmNotificationService } from './IConfirmNotificationService';
import { ConfirmNotificationService } from './ConfirmNotificationService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeNotification(overrides: Partial<Notification> = {}): Notification {
  return {
    id: 'uuid-notif-001',
    userId: 'uuid-user-001',
    user: null,
    patientId: null,
    patient: null,
    type: NotificationType.GENERAL,
    priority: NotificationPriority.NORMAL,
    title: 'Aviso de consulta',
    message: 'Sua consulta está agendada para amanhã.',
    channel: NotificationChannel.IN_APP,
    status: NotificationStatus.SENT,
    readAt: null,
    confirmedAt: null,
    scheduledFor: null,
    sentAt: null,
    createdAt: new Date('2026-06-01T08:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IConfirmNotificationService.Params> = {},
): IConfirmNotificationService.Params => ({
  id: 'uuid-notif-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ConfirmNotificationService', () => {
  let notificationsRepository: INotificationsRepository;
  let service: IConfirmNotificationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    notificationsRepository = new NotificationsRepository();
    service = new ConfirmNotificationService(notificationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando a notificação existe', () => {
    beforeEach(() => {
      vi.spyOn(notificationsRepository, 'findById').mockResolvedValue(makeNotification());
      vi.spyOn(notificationsRepository, 'update').mockResolvedValue(
        makeNotification({
          status: NotificationStatus.READ,
          readAt: new Date(),
          confirmedAt: new Date(),
        }),
      );
    });

    it('deve retornar a notificação atualizada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-notif-001' });
    });

    it('deve atualizar com status READ', async () => {
      await service.execute(makeParams());

      expect(notificationsRepository.update).toHaveBeenCalledWith(
        'uuid-notif-001',
        expect.objectContaining({ status: NotificationStatus.READ }),
      );
    });

    it('deve atualizar com readAt como instância de Date', async () => {
      await service.execute(makeParams());

      expect(notificationsRepository.update).toHaveBeenCalledWith(
        'uuid-notif-001',
        expect.objectContaining({ readAt: expect.any(Date) }),
      );
    });

    it('deve atualizar com confirmedAt como instância de Date', async () => {
      await service.execute(makeParams());

      expect(notificationsRepository.update).toHaveBeenCalledWith(
        'uuid-notif-001',
        expect.objectContaining({ confirmedAt: expect.any(Date) }),
      );
    });

    it('deve usar o id da notificação encontrada para atualizar', async () => {
      vi.spyOn(notificationsRepository, 'findById').mockResolvedValue(makeNotification({ id: 'uuid-notif-real' }));

      await service.execute(makeParams());

      expect(notificationsRepository.update).toHaveBeenCalledWith('uuid-notif-real', expect.anything());
    });

    it('deve buscar a notificação pelo id recebido', async () => {
      await service.execute(makeParams({ id: 'uuid-notif-001' }));

      expect(notificationsRepository.findById).toHaveBeenCalledWith('uuid-notif-001');
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(notificationsRepository.update).toHaveBeenCalledTimes(1);
    });
  });

  // ── Notificação não encontrada ────────────────────────────────────────────────
  describe('quando a notificação não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(notificationsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve chamar update quando notificação não existe', async () => {
      vi.spyOn(notificationsRepository, 'update').mockResolvedValue(makeNotification());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(notificationsRepository.update).not.toHaveBeenCalled();
    });
  });
});
