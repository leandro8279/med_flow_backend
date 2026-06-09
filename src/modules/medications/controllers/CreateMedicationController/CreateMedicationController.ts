import { CreateMedicationSchemaType } from '@/modules/medications/schemas';
import { ICreateMedicationService } from '@/modules/medications/services/CreateMedicationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateMedicationController implements IController {
  constructor(private readonly createMedicationService: ICreateMedicationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: CreateMedicationSchemaType = request.body;

    const result = await this.createMedicationService.execute(body);

    return { statusCode: 201, body: result };
  }
}
