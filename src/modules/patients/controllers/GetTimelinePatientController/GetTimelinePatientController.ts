import { IGetTimelinePatientService } from '@/modules/patients/services/GetTimelinePatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class GetTimelinePatientController implements IController {
  constructor(private readonly getTimelinePatientService: IGetTimelinePatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { types = '' } = request.query;
    const patientId = request.params['id'];
    const { role, sub: userId } = request.user;

    const { page, limit } = parsePagination(request.query);

    const { results, total } = await this.getTimelinePatientService.execute({
      patientId,
      role,
      userId,
      page,
      limit,
      types,
    });

    return { statusCode: 200, body: buildPaginatedResult(results, total, page, limit) };
  }
}
