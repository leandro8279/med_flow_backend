import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories';
import { IListAuditLogService, ListAuditLogService } from '@/modules/audit-logs/services/ListAuditLogService';

export function makeListAuditLogService(): IListAuditLogService {
  return new ListAuditLogService(makeAuditLogsRepository());
}
