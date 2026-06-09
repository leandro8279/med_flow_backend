import { IBlockMedicationBatchService } from '@/modules/medications/services/BlockMedicationBatchService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class BlockMedicationBatchController implements IController {
  constructor(private readonly blockMedicationBatchService: IBlockMedicationBatchService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { reason } = request.body;
    const { id: medicationId, batchId } = request.params;

    const result = await this.blockMedicationBatchService.execute({ reason, medicationId, batchId });

    return { statusCode: 200, body: result };
  }
}
