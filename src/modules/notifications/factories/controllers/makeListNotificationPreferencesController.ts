import { ListNotificationPreferencesController } from '@/modules/notifications/controllers/ListNotificationPreferencesController';
import { makeListNotificationPreferencesService } from '@/modules/notifications/factories/services/makeListNotificationPreferencesService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListNotificationPreferencesController() {
  const listNotificationPreferencesService = makeListNotificationPreferencesService();
  return ExpressControllerAdapter(new ListNotificationPreferencesController(listNotificationPreferencesService));
}
