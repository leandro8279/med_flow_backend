import { IListNotificationPreferencesService } from '@/modules/notifications/services/ListNotificationPreferencesService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListNotificationPreferencesController implements IController {
  constructor(private readonly listNotificationPreferencesService: IListNotificationPreferencesService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;

    const result = await this.listNotificationPreferencesService.execute({ userId });

    return { statusCode: 200, body: result };
  }
}
