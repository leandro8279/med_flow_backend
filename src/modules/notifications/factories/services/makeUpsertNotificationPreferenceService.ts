import { makeNotificationPreferencesRepository } from '@/modules/notifications/factories/repositories';
import { UpsertNotificationPreferenceService, IUpsertNotificationPreferenceService } from '@/modules/notifications/services/UpsertNotificationPreferenceService';

export function makeUpsertNotificationPreferenceService(): IUpsertNotificationPreferenceService {
  return new UpsertNotificationPreferenceService(makeNotificationPreferencesRepository());
}
