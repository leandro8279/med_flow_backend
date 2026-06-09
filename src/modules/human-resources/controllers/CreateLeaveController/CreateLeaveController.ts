import { CreateLeaveSchemaType } from '@/modules/human-resources/schemas';
import { ICreateLeaveService } from '@/modules/human-resources/services/CreateLeaveService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateLeaveController implements IController {
  constructor(private readonly createLeaveService: ICreateLeaveService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: CreateLeaveSchemaType = request.body;

    const result = await this.createLeaveService.execute(body);

    return { statusCode: 201, body: result };
  }
}
