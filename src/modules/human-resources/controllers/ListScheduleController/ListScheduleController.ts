import { IListScheduleService } from '@/modules/human-resources/services/ListScheduleService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListScheduleController implements IController {
  constructor(private readonly listScheduleService: IListScheduleService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { staffId = '', date = '' } = request.query;

    const result = await this.listScheduleService.execute({ staffId, date: date ? new Date(date) : undefined });

    return { statusCode: 200, body: result };
  }
}
