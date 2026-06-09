import { INotificationPreferencesRepository, NotificationPreferencesRepository } from '@/modules/notifications/repositories';

export function makeNotificationPreferencesRepository(): INotificationPreferencesRepository {
  return new NotificationPreferencesRepository();
}
