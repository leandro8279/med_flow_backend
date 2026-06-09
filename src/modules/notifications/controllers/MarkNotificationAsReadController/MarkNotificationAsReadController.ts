import { IMarkNotificationAsReadService } from '@/modules/notifications/services/MarkNotificationAsReadService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class MarkNotificationAsReadController implements IController {
  constructor(private readonly markNotificationAsReadService: IMarkNotificationAsReadService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const result = await this.markNotificationAsReadService.execute({ id });

    return { statusCode: 200, body: result };
  }
}
