import { IDeletePatientService } from '@/modules/patients/services/DeletePatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class DeletePatientController implements IController {
  constructor(private readonly deletePatientService: IDeletePatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const { id } = request.params as { id: string };

    await this.deletePatientService.execute({ id, userId });

    return { statusCode: 204, body: null };
  }
}
