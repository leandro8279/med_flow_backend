import { Notification } from '@/modules/notifications/entities/Notification';

export namespace IConfirmNotificationService {
  export type Params = {
    id: string;
  };
  export type Response = Notification;
}

export interface IConfirmNotificationService {
  execute(params: IConfirmNotificationService.Params): Promise<IConfirmNotificationService.Response>;
}
