import {
  Notification,
  NotificationChannel,
  NotificationPriority,
  NotificationStatus,
  NotificationType,
} from '@/modules/notifications/entities/Notification';
import {
  INotificationsRepository,
  NotificationsRepository,
} from '@/modules/notifications/repositories/NotificationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListNotificationByUserIdService } from './IListNotificationByUserIdService';
import { ListNotificationByUserIdService } from './ListNotificationByUserIdService';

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
    title: 'Notificação',
    message: 'Mensagem de notificação.',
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
  overrides: Partial<IListNotificationByUserIdService.Params> = {},
): IListNotificationByUserIdService.Params => ({
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListNotificationByUserIdService', () => {
  let notificationsRepository: INotificationsRepository;
  let service: IListNotificationByUserIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    notificationsRepository = new NotificationsRepository();
    service = new ListNotificationByUserIdService(notificationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem notificações', () => {
    beforeEach(() => {
      vi.spyOn(notificationsRepository, 'listByUserId').mockResolvedValue({
        items: [makeNotification(), makeNotification({ id: 'uuid-notif-002' })],
        total: 2,
      });
    });

    it('deve retornar as notificações na chave notifications', async () => {
      const result = await service.execute(makeParams());

      expect(result.notifications).toHaveLength(2);
    });

    it('deve mapear total para meta.unreadCount', async () => {
      const result = await service.execute(makeParams());

      expect(result.meta.unreadCount).toBe(2);
    });

    it('deve buscar pelo userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(notificationsRepository.listByUserId).toHaveBeenCalledWith('uuid-user-001');
    });

    it('deve retornar as notificações exatamente como retornadas pelo repositório', async () => {
      const items = [makeNotification(), makeNotification({ id: 'uuid-notif-002' })];
      vi.spyOn(notificationsRepository, 'listByUserId').mockResolvedValue({ items, total: 2 });

      const result = await service.execute(makeParams());

      expect(result.notifications).toStrictEqual(items);
    });

    it('deve chamar listByUserId exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(notificationsRepository.listByUserId).toHaveBeenCalledTimes(1);
    });
  });

  // ── Sem notificações ─────────────────────────────────────────────────────────
  describe('quando não há notificações para o usuário', () => {
    it('deve retornar lista vazia e unreadCount zero', async () => {
      vi.spyOn(notificationsRepository, 'listByUserId').mockResolvedValue({ items: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.notifications).toHaveLength(0);
      expect(result.meta.unreadCount).toBe(0);
    });
  });

  // ── Estrutura da resposta ────────────────────────────────────────────────────
  describe('estrutura da resposta', () => {
    it('deve conter as chaves notifications e meta', async () => {
      vi.spyOn(notificationsRepository, 'listByUserId').mockResolvedValue({ items: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result).toHaveProperty('notifications');
      expect(result).toHaveProperty('meta');
      expect(result.meta).toHaveProperty('unreadCount');
    });

    it('deve refletir corretamente o total de não lidas no meta', async () => {
      vi.spyOn(notificationsRepository, 'listByUserId').mockResolvedValue({
        items: [makeNotification(), makeNotification({ id: 'uuid-notif-002' }), makeNotification({ id: 'uuid-notif-003' })],
        total: 3,
      });

      const result = await service.execute(makeParams());

      expect(result.meta.unreadCount).toBe(3);
    });
  });
});
