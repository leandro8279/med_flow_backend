import { IListInsurancePlanService } from '@/modules/billing/services/ListInsurancePlanService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListInsurancePlanController implements IController {
  constructor(private readonly listInsurancePlanService: IListInsurancePlanService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const result = await this.listInsurancePlanService.execute();

    return { statusCode: 200, body: result };
  }
}
