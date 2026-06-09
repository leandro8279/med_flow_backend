import { CreateBedSchemaType } from '@/modules/hospitalizations/schemas';
import { ICreateBedService } from '@/modules/hospitalizations/services/CreateBedService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateBedController implements IController {
  constructor(private readonly createBedService: ICreateBedService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: wardId } = request.params as { id: string };
    const body: CreateBedSchemaType = request.body;

    const result = await this.createBedService.execute({ ...body, wardId });

    return { statusCode: 201, body: result };
  }
}
