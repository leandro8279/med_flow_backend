import { ConfirmNotificationController } from '@/modules/notifications/controllers/ConfirmNotificationController';
import { makeConfirmNotificationService } from '@/modules/notifications/factories/services/makeConfirmNotificationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeConfirmNotificationController() {
  const confirmNotificationService = makeConfirmNotificationService();
  return ExpressControllerAdapter(new ConfirmNotificationController(confirmNotificationService));
}
