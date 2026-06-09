import { IListMedicationService } from '@/modules/medications/services/ListMedicationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parseBoolean, parsePagination } from '@/shared/utils/pagination';

export class ListMedicationController implements IController {
  constructor(private readonly listMedicationService: IListMedicationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { search = '', isControlled } = request.query;
    const { page, limit } = parsePagination(request.query);

    const { medications, total } = await this.listMedicationService.execute({
      page,
      limit,
      search,
      isControlled: parseBoolean(isControlled),
    });

    return { statusCode: 200, body: buildPaginatedResult(medications, total, page, limit) };
  }
}
