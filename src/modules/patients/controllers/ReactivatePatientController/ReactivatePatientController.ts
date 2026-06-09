import { IReactivatePatientService } from '@/modules/patients/services/ReactivatePatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ReactivatePatientController implements IController {
  constructor(private readonly reactivatePatientService: IReactivatePatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const result = await this.reactivatePatientService.execute({ id });

    return { statusCode: 200, body: result };
  }
}
