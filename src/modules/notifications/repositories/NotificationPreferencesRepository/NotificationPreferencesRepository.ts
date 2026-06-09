import { NotificationType } from '@/modules/notifications/entities/Notification';
import { NotificationPreference } from '@/modules/notifications/entities/NotificationPreference';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { INotificationPreferencesRepository } from './INotificationPreferencesRepository';

export class NotificationPreferencesRepository implements INotificationPreferencesRepository {
  private readonly repository: Repository<NotificationPreference>;

  constructor() {
    this.repository = appDataSource.getRepository(NotificationPreference);
  }

  public async create(
    params: INotificationPreferencesRepository.Params,
  ): Promise<INotificationPreferencesRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async listByUserId(userId: string): Promise<INotificationPreferencesRepository.Result[]> {
    return this.repository.find({ where: { userId } });
  }

  public async findByUserId(
    userId: string,
    type: NotificationType,
  ): Promise<INotificationPreferencesRepository.Result | null> {
    return this.repository.findOne({ where: { userId, type } });
  }

  public async update(
    id: string,
    params: INotificationPreferencesRepository.UpdateParams,
  ): Promise<INotificationPreferencesRepository.Result> {
    await this.repository.update(id, params);

    return this.repository.findOne({ where: { id } });
  }
}
