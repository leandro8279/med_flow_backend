import {
    IRemoveAllergyPatientService
} from '@/modules/patients/services/RemoveAllergyPatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class RemoveAllergyPatientController implements IController {
  constructor(private readonly removeAllergyPatientService: IRemoveAllergyPatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id, allergyId } = request.params;

    await this.removeAllergyPatientService.execute({ patientId: id, allergyId });

    return { statusCode: 204, body: null };
  }
}
