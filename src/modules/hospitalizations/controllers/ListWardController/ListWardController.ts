import { IListWardService } from '@/modules/hospitalizations/services/ListWardService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListWardController implements IController {
  constructor(private readonly listWardService: IListWardService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const result = await this.listWardService.execute();

    return { statusCode: 200, body: result };
  }
}
