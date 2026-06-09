import { IAuditLogsRepository } from '@/modules/audit-logs/repositories';

import { IListAuditLogService } from './IListAuditLogService';

export class ListAuditLogService implements IListAuditLogService {
  constructor(private readonly auditLogsRepository: IAuditLogsRepository) {}

  public async execute(params: IListAuditLogService.Params): Promise<IListAuditLogService.Response> {
    return this.auditLogsRepository.list(params);
  }
}
