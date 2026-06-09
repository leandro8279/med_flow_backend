import { IListBedService } from '@/modules/hospitalizations/services/ListBedService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListBedController implements IController {
  constructor(private readonly listBedService: IListBedService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { status = '', type = '', wardId = '' } = request.query;

    const result = await this.listBedService.execute({ status, type, wardId });

    return { statusCode: 200, body: result };
  }
}
