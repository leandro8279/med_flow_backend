import { makeNotificationPreferencesRepository } from '@/modules/notifications/factories/repositories';
import { ListNotificationPreferencesService, IListNotificationPreferencesService } from '@/modules/notifications/services/ListNotificationPreferencesService';

export function makeListNotificationPreferencesService(): IListNotificationPreferencesService {
  return new ListNotificationPreferencesService(makeNotificationPreferencesRepository());
}
