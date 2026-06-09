import { NotificationStatus } from '@/modules/notifications/entities/Notification';
import { INotificationsRepository } from '@/modules/notifications/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IConfirmNotificationService } from './IConfirmNotificationService';

export class ConfirmNotificationService implements IConfirmNotificationService {
  constructor(private readonly notificationsRepository: INotificationsRepository) {}

  public async execute(params: IConfirmNotificationService.Params): Promise<IConfirmNotificationService.Response> {
    const notification = await this.notificationsRepository.findById(params.id);

    if (!notification) {
      throw new NotFoundError('NOTIFICATION_NOT_FOUND', 'Notificação não encontrado');
    }

    return this.notificationsRepository.update(notification.id, {
      confirmedAt: new Date(),
      readAt: new Date(),
      status: NotificationStatus.READ,
    });
  }
}
