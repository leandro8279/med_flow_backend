import { UpdateMedicationSchemaType } from '@/modules/medications/schemas';
import { IUpdateMedicationService } from '@/modules/medications/services/UpdateMedicationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class UpdateMedicationController implements IController {
  constructor(private readonly updateMedicationService: IUpdateMedicationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };
    const body: UpdateMedicationSchemaType = request.body;

    const result = await this.updateMedicationService.execute({ ...body, id });

    return { statusCode: 200, body: result };
  }
}
