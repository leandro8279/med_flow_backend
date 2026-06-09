import { INotificationsRepository, NotificationsRepository } from '@/modules/notifications/repositories';

export function makeNotificationsRepository(): INotificationsRepository {
  return new NotificationsRepository();
}
