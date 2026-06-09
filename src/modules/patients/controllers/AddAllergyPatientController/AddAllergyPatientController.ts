import { AddAllergyPatientSchemaType } from '@/modules/patients/schemas';
import { IAddAllergyPatientService } from '@/modules/patients/services/AddAllergyPatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddAllergyPatientController implements IController {
  constructor(private readonly addAllergyPatientService: IAddAllergyPatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };
    const body: AddAllergyPatientSchemaType = request.body;

    const result = await this.addAllergyPatientService.execute({ ...body, patientId: id });

    return { statusCode: 201, body: result };
  }
}
