import { IGetPatientByIdService } from '@/modules/patients/services/GetPatientByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetPatientByIdController implements IController {
  constructor(private readonly getPatientByIdService: IGetPatientByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const user = request.user;
    const { id } = request.params;

    const patient = await this.getPatientByIdService.execute({ id, role: user.role, userId: user.sub });

    return { statusCode: 200, body: patient };
  }
}
