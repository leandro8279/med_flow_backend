export namespace IMarkAllNotificationsAsReadService {
  export type Params = {
    userId: string;
  };
  export type Response = void;
}

export interface IMarkAllNotificationsAsReadService {
  execute(params: IMarkAllNotificationsAsReadService.Params): Promise<IMarkAllNotificationsAsReadService.Response>;
}
