import { NotificationChannel } from '@/modules/notifications/entities/Notification';
import { INotificationPreferencesRepository } from '@/modules/notifications/repositories';

import { IUpsertNotificationPreferenceService } from './IUpsertNotificationPreferenceService';

export class UpsertNotificationPreferenceService implements IUpsertNotificationPreferenceService {
  constructor(private readonly notificationPreferencesRepository: INotificationPreferencesRepository) {}

  public async execute(
    params: IUpsertNotificationPreferenceService.Params,
  ): Promise<IUpsertNotificationPreferenceService.Response> {
    const notificationPreference = await this.notificationPreferencesRepository.findByUserId(
      params.userId,
      params.type,
    );

    if (notificationPreference) {
      return this.notificationPreferencesRepository.update(notificationPreference.id, {
        channel: params.channel,
        isEnabled: params.isEnabled,
      });
    }

    return this.notificationPreferencesRepository.create({
      type: params.type,
      userId: params.userId,
      isEnabled: params.isEnabled ?? true,
      channel: params.channel ?? NotificationChannel.IN_APP,
    });
  }
}
