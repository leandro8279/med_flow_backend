import { IGetMedicationByIdService } from '@/modules/medications/services/GetMedicationByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetMedicationByIdController implements IController {
  constructor(private readonly getMedicationByIdService: IGetMedicationByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: medicationId } = request.params as { id: string };

    const result = await this.getMedicationByIdService.execute({ medicationId });

    return { statusCode: 200, body: result };
  }
}
