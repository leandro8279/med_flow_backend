import { IListMedicationAlertsServiceService } from '@/modules/pharmacies/services/ListMedicationAlertsServiceService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListMedicationAlertsServiceController implements IController {
  constructor(private readonly listMedicationAlertsServiceService: IListMedicationAlertsServiceService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const result = await this.listMedicationAlertsServiceService.execute();

    return { statusCode: 200, body: result };
  }
}
