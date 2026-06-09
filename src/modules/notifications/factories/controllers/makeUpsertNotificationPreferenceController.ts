import { UpsertNotificationPreferenceController } from '@/modules/notifications/controllers/UpsertNotificationPreferenceController';
import { makeUpsertNotificationPreferenceService } from '@/modules/notifications/factories/services/makeUpsertNotificationPreferenceService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeUpsertNotificationPreferenceController() {
  const upsertNotificationPreferenceService = makeUpsertNotificationPreferenceService();
  return ExpressControllerAdapter(new UpsertNotificationPreferenceController(upsertNotificationPreferenceService));
}
