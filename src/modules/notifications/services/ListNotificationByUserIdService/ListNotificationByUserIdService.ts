import { INotificationsRepository } from '@/modules/notifications/repositories';

import { IListNotificationByUserIdService } from './IListNotificationByUserIdService';

export class ListNotificationByUserIdService implements IListNotificationByUserIdService {
  constructor(private readonly notificationsRepository: INotificationsRepository) {}

  public async execute(
    params: IListNotificationByUserIdService.Params,
  ): Promise<IListNotificationByUserIdService.Response> {
    const { items, total } = await this.notificationsRepository.listByUserId(params.userId);

    return { notifications: items, meta: { unreadCount: total } };
  }
}
