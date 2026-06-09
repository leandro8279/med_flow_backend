import { CreateBatchSchemaType } from '@/modules/medications/schemas';
import { ICreateBatchService } from '@/modules/medications/services/CreateBatchService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateBatchController implements IController {
  constructor(private readonly createBatchService: ICreateBatchService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };
    const body: CreateBatchSchemaType = request.body;

    const result = await this.createBatchService.execute({ ...body, medicationId: id });

    return { statusCode: 201, body: result };
  }
}
