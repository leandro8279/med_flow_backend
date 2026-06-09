import { Notification } from '@/modules/notifications/entities/Notification';

export namespace IMarkNotificationAsReadService {
  export type Params = {
    id: string;
  };
  export type Response = Notification;
}

export interface IMarkNotificationAsReadService {
  execute(params: IMarkNotificationAsReadService.Params): Promise<IMarkNotificationAsReadService.Response>;
}
