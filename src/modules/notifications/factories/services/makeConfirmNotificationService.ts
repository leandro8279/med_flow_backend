import { makeNotificationsRepository } from '@/modules/notifications/factories/repositories';
import { ConfirmNotificationService, IConfirmNotificationService } from '@/modules/notifications/services/ConfirmNotificationService';

export function makeConfirmNotificationService(): IConfirmNotificationService {
  return new ConfirmNotificationService(makeNotificationsRepository());
}
