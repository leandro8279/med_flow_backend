import { UpdateBedStatusSchemaType } from '@/modules/hospitalizations/schemas';
import { IUpdateBedStatusService } from '@/modules/hospitalizations/services/UpdateBedStatusService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class UpdateBedStatusController implements IController {
  constructor(private readonly updateBedStatusService: IUpdateBedStatusService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: bedId } = request.params;

    const body: UpdateBedStatusSchemaType = request.body;

    const result = await this.updateBedStatusService.execute({ ...body, bedId });

    return { statusCode: 200, body: result };
  }
}
