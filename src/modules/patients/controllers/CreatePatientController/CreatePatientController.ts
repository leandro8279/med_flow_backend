import { CreatePatientSchemaType } from '@/modules/patients/schemas';
import { ICreatePatientService } from '@/modules/patients/services/CreatePatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreatePatientController implements IController {
  constructor(private readonly createPatientService: ICreatePatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: CreatePatientSchemaType = request.body;

    const patient = await this.createPatientService.execute({ ...body, userId });

    return { statusCode: 201, body: patient };
  }
}
