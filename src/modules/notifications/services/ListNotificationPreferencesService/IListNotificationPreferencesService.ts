import { NotificationPreference } from '@/modules/notifications/entities/NotificationPreference';

export namespace IListNotificationPreferencesService {
  export type Params = {
    userId: string;
  };
  export type Response = NotificationPreference[];
}

export interface IListNotificationPreferencesService {
  execute(params: IListNotificationPreferencesService.Params): Promise<IListNotificationPreferencesService.Response>;
}
