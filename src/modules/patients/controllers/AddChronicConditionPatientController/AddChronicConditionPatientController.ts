import { AddChronicConditionSchemaType } from '@/modules/patients/schemas';
import {
    IAddChronicConditionPatientService
} from '@/modules/patients/services/AddChronicConditionPatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddChronicConditionPatientController implements IController {
  constructor(private readonly addChronicConditionPatientService: IAddChronicConditionPatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: patientId } = request.params as { id: string };
    const body: AddChronicConditionSchemaType = request.body;

    const result = await this.addChronicConditionPatientService.execute({ ...body, patientId });

    return { statusCode: 201, body: result };
  }
}
