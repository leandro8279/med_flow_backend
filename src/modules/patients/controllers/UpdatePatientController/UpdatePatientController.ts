import { UpdatePatientSchemaType } from '@/modules/patients/schemas';
import { IUpdatePatientService } from '@/modules/patients/services/UpdatePatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class UpdatePatientController implements IController {
  constructor(private readonly updatePatientService: IUpdatePatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params;
    const userId = request.user.sub;
    const body: UpdatePatientSchemaType = request.body;

    const patient = await this.updatePatientService.execute({ ...body, id, userId });

    return { statusCode: 200, body: patient };
  }
}
