import { IMarkAllNotificationsAsReadService } from '@/modules/notifications/services/MarkAllNotificationsAsReadService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class MarkAllNotificationsAsReadController implements IController {
  constructor(private readonly markAllNotificationsAsReadService: IMarkAllNotificationsAsReadService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;

    const result = await this.markAllNotificationsAsReadService.execute({ userId });

    return { statusCode: 204, body: null };
  }
}
