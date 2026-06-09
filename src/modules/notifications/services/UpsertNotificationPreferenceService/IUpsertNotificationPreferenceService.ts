import { NotificationChannel, NotificationType } from '@/modules/notifications/entities/Notification';
import { NotificationPreference } from '@/modules/notifications/entities/NotificationPreference';

export namespace IUpsertNotificationPreferenceService {
  export type Params = {
    userId: string;
    isEnabled: boolean;
    type: NotificationType;
    channel: NotificationChannel;
  };
  export type Response = NotificationPreference;
}

export interface IUpsertNotificationPreferenceService {
  execute(params: IUpsertNotificationPreferenceService.Params): Promise<IUpsertNotificationPreferenceService.Response>;
}
