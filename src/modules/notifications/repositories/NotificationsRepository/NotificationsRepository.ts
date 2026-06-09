import { Notification, NotificationStatus } from '@/modules/notifications/entities/Notification';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { IsNull, Repository } from 'typeorm';

import { INotificationsRepository } from './INotificationsRepository';

export class NotificationsRepository implements INotificationsRepository {
  private readonly repository: Repository<Notification>;

  constructor() {
    this.repository = appDataSource.getRepository(Notification);
  }

  public async create(params: INotificationsRepository.Params): Promise<INotificationsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<INotificationsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async listByUserId(userId: string): Promise<{ items: INotificationsRepository.Result[]; total: number }> {
    const [items, total] = await this.repository.findAndCount({
      take: 50,
      where: { userId },
      order: { createdAt: 'desc' },
    });

    return { items, total };
  }

  public async update(
    id: string,
    params: INotificationsRepository.UpdateParams,
  ): Promise<INotificationsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<INotificationsRepository.Result>;
  }

  public async updateMany(userId: string): Promise<void> {
    await this.repository.update(
      { userId: userId, readAt: IsNull() },
      { readAt: new Date(), status: NotificationStatus.READ },
    );
  }
}
