import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories';
import { GetAuditLogByIdService, IGetAuditLogByIdService } from '@/modules/audit-logs/services/GetAuditLogByIdService';

export function makeGetAuditLogByIdService(): IGetAuditLogByIdService {
  return new GetAuditLogByIdService(makeAuditLogsRepository());
}
