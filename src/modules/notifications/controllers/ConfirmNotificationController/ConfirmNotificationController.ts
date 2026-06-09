import { IConfirmNotificationService } from '@/modules/notifications/services/ConfirmNotificationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ConfirmNotificationController implements IController {
  constructor(private readonly confirmNotificationService: IConfirmNotificationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const result = await this.confirmNotificationService.execute({ id });

    return { statusCode: 200, body: result };
  }
}
