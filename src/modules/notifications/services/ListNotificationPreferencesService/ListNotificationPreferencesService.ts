import { INotificationPreferencesRepository } from '@/modules/notifications/repositories';

import { IListNotificationPreferencesService } from './IListNotificationPreferencesService';

export class ListNotificationPreferencesService implements IListNotificationPreferencesService {
  constructor(private readonly notificationPreferencesRepository: INotificationPreferencesRepository) {}

  public async execute(
    params: IListNotificationPreferencesService.Params,
  ): Promise<IListNotificationPreferencesService.Response> {
    return this.notificationPreferencesRepository.listByUserId(params.userId);
  }
}
