import { ListAppointmentSchemaType } from '@/modules/appointments/schemas';
import { IListAppointmentService } from '@/modules/appointments/services/ListAppointmentService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListAppointmentController implements IController {
  constructor(private readonly listAppointmentService: IListAppointmentService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { sub: userId, role } = request.user;
    const query: ListAppointmentSchemaType = request.query;
    const { page, limit } = parsePagination(request.query);

    const { appointments, total } = await this.listAppointmentService.execute({ ...query, page, limit, role, userId });

    return { statusCode: 200, body: buildPaginatedResult(appointments, total, page, limit) };
  }
}
