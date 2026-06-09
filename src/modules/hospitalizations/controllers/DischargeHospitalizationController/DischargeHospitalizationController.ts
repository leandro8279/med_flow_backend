import { DischargeHospitalizationSchemaType } from '@/modules/hospitalizations/schemas';
import { IDischargeHospitalizationService } from '@/modules/hospitalizations/services/DischargeHospitalizationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class DischargeHospitalizationController implements IController {
  constructor(private readonly dischargeHospitalizationService: IDischargeHospitalizationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: DischargeHospitalizationSchemaType = request.body;
    const { id: hospitalizationId } = request.params as { id: string };

    const result = await this.dischargeHospitalizationService.execute({ ...body, userId, hospitalizationId });

    return { statusCode: 200, body: result };
  }
}
