import { AddPrescriptionSchemaType } from '@/modules/medical-records/schemas';
import { IAddPrescriptionService } from '@/modules/medical-records/services/AddPrescriptionService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddPrescriptionController implements IController {
  constructor(private readonly addPrescriptionService: IAddPrescriptionService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: AddPrescriptionSchemaType = request.body;
    const { id: medicalRecordId } = request.params as { id: string };

    const result = await this.addPrescriptionService.execute({ ...body, userId, medicalRecordId });

    return { statusCode: 201, body: result };
  }
}
