import { makeNotificationsRepository } from '@/modules/notifications/factories/repositories';
import { MarkAllNotificationsAsReadService, IMarkAllNotificationsAsReadService } from '@/modules/notifications/services/MarkAllNotificationsAsReadService';

export function makeMarkAllNotificationsAsReadService(): IMarkAllNotificationsAsReadService {
  return new MarkAllNotificationsAsReadService(makeNotificationsRepository());
}
