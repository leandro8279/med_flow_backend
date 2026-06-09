import { Notification } from '@/modules/notifications/entities/Notification';

export interface INotificationsRepository {
  create(params: INotificationsRepository.Params): Promise<INotificationsRepository.Result>;
  findById(id: string): Promise<INotificationsRepository.Result | null>;
  updateMany(userId: string): Promise<void>;
  listByUserId(userId: string): Promise<{ items: INotificationsRepository.Result[]; total: number }>;
  update(id: string, params: INotificationsRepository.UpdateParams): Promise<INotificationsRepository.Result>;
}

export namespace INotificationsRepository {
  export type Params = {
    // TODO: definir os parâmetros de criação
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = Notification;

  export type UpdateParams = Partial<Notification>;
}
