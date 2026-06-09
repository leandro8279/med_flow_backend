import { IGetAuditLogByIdService } from '@/modules/audit-logs/services/GetAuditLogByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetAuditLogByIdController implements IController {
  constructor(private readonly getAuditLogByIdService: IGetAuditLogByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const result = await this.getAuditLogByIdService.execute({ id });

    return { statusCode: 200, body: result };
  }
}
