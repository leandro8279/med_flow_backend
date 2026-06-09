import { makeNotificationsRepository } from '@/modules/notifications/factories/repositories';
import { MarkNotificationAsReadService, IMarkNotificationAsReadService } from '@/modules/notifications/services/MarkNotificationAsReadService';

export function makeMarkNotificationAsReadService(): IMarkNotificationAsReadService {
  return new MarkNotificationAsReadService(makeNotificationsRepository());
}
