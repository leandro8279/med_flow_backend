import { CreateScheduleSchemaType } from '@/modules/human-resources/schemas';
import { ICreateScheduleService } from '@/modules/human-resources/services/CreateScheduleService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateScheduleController implements IController {
  constructor(private readonly createScheduleService: ICreateScheduleService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: CreateScheduleSchemaType = request.body;

    const result = await this.createScheduleService.execute(body);

    return { statusCode: 201, body: result };
  }
}
