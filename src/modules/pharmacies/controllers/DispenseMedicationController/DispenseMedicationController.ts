import { DispenseMedicationSchemaType } from '@/modules/pharmacies/schemas';
import { IDispenseMedicationService } from '@/modules/pharmacies/services/DispenseMedicationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class DispenseMedicationController implements IController {
  constructor(private readonly dispenseMedicationService: IDispenseMedicationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: DispenseMedicationSchemaType = request.body;

    await this.dispenseMedicationService.execute({ ...body, userId });

    return { statusCode: 201, body: { message: 'Dispensação realizada com sucesso' } };
  }
}
