import { ListNotificationByUserIdController } from '@/modules/notifications/controllers/ListNotificationByUserIdController';
import { makeListNotificationByUserIdService } from '@/modules/notifications/factories/services/makeListNotificationByUserIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListNotificationByUserIdController() {
  const listNotificationByUserIdService = makeListNotificationByUserIdService();
  return ExpressControllerAdapter(new ListNotificationByUserIdController(listNotificationByUserIdService));
}
