import { Notification } from '@/modules/notifications/entities/Notification';

export namespace IListNotificationByUserIdService {
  export type Params = {
    userId: string;
  };
  export type Response = {
    notifications: Notification[];
    meta: { unreadCount: number };
  };
}

export interface IListNotificationByUserIdService {
  execute(params: IListNotificationByUserIdService.Params): Promise<IListNotificationByUserIdService.Response>;
}
