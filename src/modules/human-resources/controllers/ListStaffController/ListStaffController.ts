import { IListStaffService } from '@/modules/human-resources/services/ListStaffService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListStaffController implements IController {
  constructor(private readonly listStaffService: IListStaffService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const result = await this.listStaffService.execute();

    return { statusCode: 200, body: result };
  }
}
