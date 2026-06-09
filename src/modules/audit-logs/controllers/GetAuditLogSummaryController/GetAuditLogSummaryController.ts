import { GetAuditLogSummarySchemaType } from '@/modules/audit-logs/schemas';
import { IGetAuditLogSummaryService } from '@/modules/audit-logs/services/GetAuditLogSummaryService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetAuditLogSummaryController implements IController {
  constructor(private readonly getAuditLogSummaryService: IGetAuditLogSummaryService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { from, to }: GetAuditLogSummarySchemaType = request.query;

    const result = await this.getAuditLogSummaryService.execute({
      to: to ? new Date(to) : undefined,
      from: from ? new Date(from) : undefined,
    });

    return { statusCode: 200, body: result };
  }
}
