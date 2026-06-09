import { IListPatientService } from '@/modules/patients/services/ListPatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListPatientController implements IController {
  constructor(private readonly listPatientService: IListPatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const query = request.query;
    const { page, limit } = parsePagination(query);

    const { patients, total } = await this.listPatientService.execute({
      page,
      limit,
      search: query.search as string | undefined,
      isActive: query.isActive !== undefined ? query.isActive === 'true' : undefined,
    });

    return { statusCode: 200, body: buildPaginatedResult(patients, total, page, limit) };
  }
}
