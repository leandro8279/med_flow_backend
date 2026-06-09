import { IListNotificationByUserIdService } from '@/modules/notifications/services/ListNotificationByUserIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListNotificationByUserIdController implements IController {
  constructor(private readonly listNotificationByUserIdService: IListNotificationByUserIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;

    const result = await this.listNotificationByUserIdService.execute({ userId });

    return { statusCode: 200, body: result };
  }
}
