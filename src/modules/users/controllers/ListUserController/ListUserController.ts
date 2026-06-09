import { IListUserService } from '@/modules/users/services/ListUserService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListUserController implements IController {
  constructor(private readonly listUserService: IListUserService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const role = request.query['role'];
    const { page, limit } = parsePagination(request.query);

    const { users, total } = await this.listUserService.execute({ page, limit, role });

    return { statusCode: 200, body: buildPaginatedResult(users, total, page, limit) };
  }
}
