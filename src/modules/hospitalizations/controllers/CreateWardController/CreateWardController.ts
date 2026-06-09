import { CreateWardSchemaType } from '@/modules/hospitalizations/schemas';
import { ICreateWardService } from '@/modules/hospitalizations/services/CreateWardService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateWardController implements IController {
  constructor(private readonly createWardService: ICreateWardService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: CreateWardSchemaType = request.body;

    const result = await this.createWardService.execute(body);

    return { statusCode: 201, body: result };
  }
}
