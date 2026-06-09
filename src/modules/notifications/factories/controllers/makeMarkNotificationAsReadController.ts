import { MarkNotificationAsReadController } from '@/modules/notifications/controllers/MarkNotificationAsReadController';
import { makeMarkNotificationAsReadService } from '@/modules/notifications/factories/services/makeMarkNotificationAsReadService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeMarkNotificationAsReadController() {
  const markNotificationAsReadService = makeMarkNotificationAsReadService();
  return ExpressControllerAdapter(new MarkNotificationAsReadController(markNotificationAsReadService));
}
