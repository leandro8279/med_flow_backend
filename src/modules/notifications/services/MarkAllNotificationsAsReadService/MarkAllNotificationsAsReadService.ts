import { INotificationsRepository } from '@/modules/notifications/repositories';

import { IMarkAllNotificationsAsReadService } from './IMarkAllNotificationsAsReadService';

export class MarkAllNotificationsAsReadService implements IMarkAllNotificationsAsReadService {
  constructor(private readonly notificationsRepository: INotificationsRepository) {}

  public async execute(
    params: IMarkAllNotificationsAsReadService.Params,
  ): Promise<IMarkAllNotificationsAsReadService.Response> {
    return this.notificationsRepository.updateMany(params.userId);
  }
}
