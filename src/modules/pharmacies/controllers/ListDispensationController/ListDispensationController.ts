import { IListDispensationService } from '@/modules/pharmacies/services/ListDispensationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListDispensationController implements IController {
  constructor(private readonly listDispensationService: IListDispensationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { page, limit } = parsePagination(request.query);

    const { dispensations, total } = await this.listDispensationService.execute({ page, limit });

    return { statusCode: 200, body: buildPaginatedResult(dispensations, total, page, limit) };
  }
}
