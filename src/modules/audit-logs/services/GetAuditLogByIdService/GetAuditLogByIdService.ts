import { IAuditLogsRepository } from '@/modules/audit-logs/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetAuditLogByIdService } from './IGetAuditLogByIdService';

export class GetAuditLogByIdService implements IGetAuditLogByIdService {
  constructor(private readonly auditLogsRepository: IAuditLogsRepository) {}

  public async execute(params: IGetAuditLogByIdService.Params): Promise<IGetAuditLogByIdService.Response> {
    const log = await this.auditLogsRepository.findById(params.id);

    if (!log) {
      throw new NotFoundError('AUDIT_LOG_NOT_FOUND', 'Log não encontrado');
    }

    return log;
  }
}
