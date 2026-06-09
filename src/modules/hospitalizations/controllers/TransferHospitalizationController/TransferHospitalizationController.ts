import { TransferHospitalizationSchemaType } from '@/modules/hospitalizations/schemas';
import { ITransferHospitalizationService } from '@/modules/hospitalizations/services/TransferHospitalizationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class TransferHospitalizationController implements IController {
  constructor(private readonly transferHospitalizationService: ITransferHospitalizationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: TransferHospitalizationSchemaType = request.body;
    const { id: hospitalizationId } = request.params as { id: string };

    const result = await this.transferHospitalizationService.execute({ ...body, userId, hospitalizationId });

    return { statusCode: 200, body: result };
  }
}
