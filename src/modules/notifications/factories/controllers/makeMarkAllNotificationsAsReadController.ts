import { MarkAllNotificationsAsReadController } from '@/modules/notifications/controllers/MarkAllNotificationsAsReadController';
import { makeMarkAllNotificationsAsReadService } from '@/modules/notifications/factories/services/makeMarkAllNotificationsAsReadService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeMarkAllNotificationsAsReadController() {
  const markAllNotificationsAsReadService = makeMarkAllNotificationsAsReadService();
  return ExpressControllerAdapter(new MarkAllNotificationsAsReadController(markAllNotificationsAsReadService));
}
