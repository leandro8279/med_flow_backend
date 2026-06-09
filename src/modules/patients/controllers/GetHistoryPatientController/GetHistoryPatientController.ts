import { IGetHistoryPatientService } from '@/modules/patients/services/GetHistoryPatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetHistoryPatientController implements IController {
  constructor(private readonly getHistoryPatientService: IGetHistoryPatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const history = await this.getHistoryPatientService.execute({ id });

    return { statusCode: 200, body: history };
  }
}
