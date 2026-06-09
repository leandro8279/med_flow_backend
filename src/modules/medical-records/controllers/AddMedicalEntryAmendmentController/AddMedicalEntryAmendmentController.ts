import { AddMedicalEntryAmendmentSchemaType } from '@/modules/medical-records/schemas';
import { IAddMedicalEntryAmendmentService } from '@/modules/medical-records/services/AddMedicalEntryAmendmentService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddMedicalEntryAmendmentController implements IController {
  constructor(private readonly addMedicalEntryAmendmentService: IAddMedicalEntryAmendmentService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const { entryId } = request.params as { entryId: string };
    const body: AddMedicalEntryAmendmentSchemaType = request.body;

    const result = await this.addMedicalEntryAmendmentService.execute({ ...body, entryId, userId });

    return { statusCode: 201, body: result };
  }
}
