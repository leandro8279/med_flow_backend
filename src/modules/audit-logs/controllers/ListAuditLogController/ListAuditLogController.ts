import { ListAuditLogSchemaType } from '@/modules/audit-logs/schemas';
import { IListAuditLogService } from '@/modules/audit-logs/services/ListAuditLogService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListAuditLogController implements IController {
  constructor(private readonly listAuditLogService: IListAuditLogService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const query: ListAuditLogSchemaType = request.body;
    const { skip, take, page, limit } = parsePagination(request.query);

    const { logs, total } = await this.listAuditLogService.execute({ ...query, page, limit });

    return { statusCode: 200, body: buildPaginatedResult(logs, total, page, limit) };
  }
}
