import { IListWaitListEntryService } from '@/modules/appointments/services/ListWaitListEntryService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListWaitListEntryController implements IController {
  constructor(private readonly listWaitListEntryService: IListWaitListEntryService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { doctorId } = request.params as { doctorId: string };

    const result = await this.listWaitListEntryService.execute({ doctorId });

    return { statusCode: 200, body: result };
  }
}
