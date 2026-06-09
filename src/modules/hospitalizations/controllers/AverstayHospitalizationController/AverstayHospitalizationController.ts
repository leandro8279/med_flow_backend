import { IAverstayHospitalizationService } from '@/modules/hospitalizations/services/AverstayHospitalizationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AverstayHospitalizationController implements IController {
  constructor(private readonly averstayHospitalizationService: IAverstayHospitalizationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const result = await this.averstayHospitalizationService.execute();

    return { statusCode: 200, body: result };
  }
}
