import { IListMedicationStockAlertsService } from '@/modules/medications/services/ListMedicationStockAlertsService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListMedicationStockAlertsController implements IController {
  constructor(private readonly listMedicationStockAlertsService: IListMedicationStockAlertsService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const result = await this.listMedicationStockAlertsService.execute();

    return { statusCode: 200, body: result };
  }
}
