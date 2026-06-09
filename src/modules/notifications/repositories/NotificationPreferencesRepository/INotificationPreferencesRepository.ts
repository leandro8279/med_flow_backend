import { NotificationChannel, NotificationType } from '@/modules/notifications/entities/Notification';
import { NotificationPreference } from '@/modules/notifications/entities/NotificationPreference';

export interface INotificationPreferencesRepository {
  findByUserId(userId: string, type: NotificationType): Promise<INotificationPreferencesRepository.Result | null>;
  create(params: INotificationPreferencesRepository.Params): Promise<INotificationPreferencesRepository.Result>;
  update(
    id: string,
    params: INotificationPreferencesRepository.UpdateParams,
  ): Promise<INotificationPreferencesRepository.Result>;
  listByUserId(userId: string): Promise<INotificationPreferencesRepository.Result[]>;
}

export namespace INotificationPreferencesRepository {
  export type Params = {
    userId: string;
    isEnabled: boolean;
    type: NotificationType;
    channel: NotificationChannel;
  };

  export type UpdateParams = Partial<NotificationPreference>;
  export type Result = NotificationPreference;
}
