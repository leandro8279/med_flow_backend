import { AddMedicalEntrySchemaType } from '@/modules/medical-records/schemas';
import { IAddMedicalEntryService } from '@/modules/medical-records/services/AddMedicalEntryService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddMedicalEntryController implements IController {
  constructor(private readonly addMedicalEntryService: IAddMedicalEntryService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { sub: userId, role } = request.user;
    const body: AddMedicalEntrySchemaType = request.body;
    const { id: medicalRecordId } = request.params as { id: string };

    const result = await this.addMedicalEntryService.execute({ ...body, medicalRecordId, userId, role });

    return { statusCode: 201, body: result };
  }
}
