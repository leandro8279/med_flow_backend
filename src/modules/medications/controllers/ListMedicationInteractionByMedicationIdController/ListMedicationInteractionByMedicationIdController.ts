import { IListMedicationInteractionByMedicationIdService } from '@/modules/medications/services/ListMedicationInteractionByMedicationIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListMedicationInteractionByMedicationIdController implements IController {
  constructor(
    private readonly listMedicationInteractionByMedicationIdService: IListMedicationInteractionByMedicationIdService,
  ) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: medicationId } = request.params as { id: string };

    const result = await this.listMedicationInteractionByMedicationIdService.execute({ medicationId });

    return { statusCode: 200, body: result };
  }
}
