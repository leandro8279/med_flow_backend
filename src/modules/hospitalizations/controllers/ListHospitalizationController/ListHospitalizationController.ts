import { IListHospitalizationService } from '@/modules/hospitalizations/services/ListHospitalizationService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListHospitalizationController implements IController {
  constructor(private readonly listHospitalizationService: IListHospitalizationService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { status = '', patientId = '' } = request.query;
    const { page, limit } = parsePagination(request.query);

    const { hospitalizations, total } = await this.listHospitalizationService.execute({
      status,
      page,
      limit,
      patientId,
    });

    return { statusCode: 200, body: buildPaginatedResult(hospitalizations, total, page, limit) };
  }
}
