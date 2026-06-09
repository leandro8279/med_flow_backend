import { ReturnDispensedMedicationSchemaType } from '@/modules/pharmacies/schemas';
import { IReturnDispensedMedicationService } from '@/modules/pharmacies/services/ReturnDispensedMedicationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ReturnDispensedMedicationController implements IController {
  constructor(private readonly returnDispensedMedicationService: IReturnDispensedMedicationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: ReturnDispensedMedicationSchemaType = request.body;

    await this.returnDispensedMedicationService.execute({ ...body, userId });

    return { statusCode: 200, body: { message: 'Devolução registrada com sucesso', destination: body.destination } };
  }
}
