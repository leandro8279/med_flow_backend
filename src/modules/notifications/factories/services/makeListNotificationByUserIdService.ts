import { makeNotificationsRepository } from '@/modules/notifications/factories/repositories';
import { ListNotificationByUserIdService, IListNotificationByUserIdService } from '@/modules/notifications/services/ListNotificationByUserIdService';

export function makeListNotificationByUserIdService(): IListNotificationByUserIdService {
  return new ListNotificationByUserIdService(makeNotificationsRepository());
}
