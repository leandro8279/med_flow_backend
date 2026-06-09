import { IUpsertNotificationPreferenceService } from '@/modules/notifications/services/UpsertNotificationPreferenceService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class UpsertNotificationPreferenceController implements IController {
  constructor(private readonly upsertNotificationPreferenceService: IUpsertNotificationPreferenceService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body = request.body;

    const result = await this.upsertNotificationPreferenceService.execute({ ...body, userId });

    return { statusCode: 200, body: result };
  }
}
