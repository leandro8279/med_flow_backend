import { NotificationStatus } from '@/modules/notifications/entities/Notification';
import { INotificationsRepository } from '@/modules/notifications/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IMarkNotificationAsReadService } from './IMarkNotificationAsReadService';

export class MarkNotificationAsReadService implements IMarkNotificationAsReadService {
  constructor(private readonly notificationsRepository: INotificationsRepository) {}

  public async execute(
    params: IMarkNotificationAsReadService.Params,
  ): Promise<IMarkNotificationAsReadService.Response> {
    const notification = await this.notificationsRepository.findById(params.id);

    if (!notification) {
      throw new NotFoundError('NOTIFICATION_NOT_FOUND', 'Notificação não encontrado');
    }

    return this.notificationsRepository.update(notification.id, {
      readAt: new Date(),
      status: NotificationStatus.READ,
    });
  }
}
