import { ISignMedicalEntryService } from '@/modules/medical-records/services/SignMedicalEntryService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class SignMedicalEntryController implements IController {
  constructor(private readonly signMedicalEntryService: ISignMedicalEntryService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const { entryId } = request.params as { entryId: string };

    const result = await this.signMedicalEntryService.execute({ entryId, userId });

    return { statusCode: 200, body: result };
  }
}
